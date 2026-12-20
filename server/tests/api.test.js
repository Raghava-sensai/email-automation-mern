import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

// Mock emailService so tests run fast and deterministically offline
vi.mock("../src/services/emailService.js", () => ({
  getEmailProvider: vi.fn(() => "ethereal"),
  verifyEmailTransporter: vi.fn(async () => ({ ok: true, emailProvider: "ethereal" })),
  sendEmail: vi.fn(async ({ to }) => ({
    messageId: `<mock-${Date.now()}@test.local>`,
    previewUrl: `https://ethereal.email/message/mock-${encodeURIComponent(to)}`,
    mode: "ethereal"
  })),
  resetEmailTransporter: vi.fn()
}));

import app from "../src/app.js";
import { connectDB, disconnectDB } from "../src/config/db.js";
import { Template } from "../src/models/Template.js";
import { Trigger } from "../src/models/Trigger.js";
import { DeliveryLog } from "../src/models/DeliveryLog.js";
import { sendEmail } from "../src/services/emailService.js";

let mongoServer;

beforeAll(async () => {
  if (process.env.MONGODB_TEST_URI) {
    await connectDB(process.env.MONGODB_TEST_URI);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
  }
  await Promise.all([Template.init(), Trigger.init(), DeliveryLog.init()]);
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Template.deleteMany({}),
    Trigger.deleteMany({}),
    DeliveryLog.deleteMany({})
  ]);
  vi.clearAllMocks();
});

describe("Email Automation MERN API", () => {
  it("GET /api/health returns database and emailProvider", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.database).toBe("connected");
    expect(res.body.emailProvider).toBe("ethereal");
  });

  it("POST /api/templates creates a template and auto-extracts {{variables}}", async () => {
    const res = await request(app)
      .post("/api/templates")
      .send({
        name: "Low Credits Alert",
        subject: "Hi {{name}}, only {{credits}} left",
        htmlBody: "<p>Hello {{name}}, balance: <strong>{{credits}}</strong> ({{plan}})</p>"
      });

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.variables.sort()).toEqual(["credits", "name", "plan"]);
  });

  it("POST /api/templates rejects duplicate template names with 409", async () => {
    const body = {
      name: "Welcome Email",
      subject: "Welcome {{name}}",
      htmlBody: "<p>Hi {{name}}</p>"
    };
    const first = await request(app).post("/api/templates").send(body);
    expect(first.status).toBe(201);

    const dup = await request(app).post("/api/templates").send(body);
    expect(dup.status).toBe(409);
    expect(dup.body.ok).toBe(false);
  });

  it("POST /api/triggers fails with 400 when templateId is missing", async () => {
    const res = await request(app).post("/api/triggers").send({
      name: "Orphan Trigger",
      eventName: "user.signup"
    });
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  it("POST /api/triggers fails with 404 when templateId does not exist", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).post("/api/triggers").send({
      name: "Missing Template Trigger",
      eventName: "user.signup",
      templateId: fakeId
    });
    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
  });

  it("DELETE /api/templates/:id returns 409 when referenced by a trigger", async () => {
    const tpl = await Template.create({
      name: "In Use Template",
      subject: "Hello",
      htmlBody: "<p>Hello</p>"
    });
    await Trigger.create({
      name: "Linked Trigger",
      eventName: "user.signup",
      templateId: tpl._id
    });

    const delRes = await request(app).delete(`/api/templates/${tpl._id}`);
    expect(delRes.status).toBe(409);
    expect(delRes.body.message).toMatch(/Linked Trigger/);
  });

  it("POST /api/preview returns renderedSubject, renderedHtml, and missingVariables", async () => {
    const tpl = await Template.create({
      name: "Credits Preview",
      subject: "Hi {{name}}, {{credits}} left",
      htmlBody: "<p>Hello {{name}}! Safe: {{note}}</p>"
    });

    const res = await request(app)
      .post("/api/preview")
      .send({
        templateId: tpl._id.toString(),
        metadata: { name: "Aarav", note: "<b>ok</b>" }
      });

    expect(res.status).toBe(200);
    expect(res.body.data.renderedSubject).toBe("Hi Aarav, {{credits}} left");
    expect(res.body.data.renderedHtml).toContain("&lt;b&gt;ok&lt;/b&gt;");
    expect(res.body.data.missingVariables).toEqual(["credits"]);
  });

  it("POST /api/events sends email, logs status 'sent', and returns previewUrl", async () => {
    const tpl = await Template.create({
      name: "Low Credits Alert",
      subject: "Hi {{name}}, {{credits}} credits left",
      htmlBody: "<p>Top up soon, {{name}}!</p>"
    });
    await Trigger.create({
      name: "Notify Low Credits",
      eventName: "credits.low",
      templateId: tpl._id,
      isActive: true,
      condition: { field: "credits", operator: "lt", value: 10 }
    });

    const res = await request(app)
      .post("/api/events")
      .send({
        eventName: "credits.low",
        metadata: { email: "aarav@example.com", name: "Aarav", credits: 5 }
      });

    expect(res.status).toBe(200);
    expect(res.body.data.matchedCount).toBe(1);
    expect(res.body.data.results[0].status).toBe("sent");
    expect(res.body.data.results[0].previewUrl).toContain("ethereal.email");
    expect(sendEmail).toHaveBeenCalledTimes(1);

    const logs = await DeliveryLog.find({});
    expect(logs).toHaveLength(1);
    expect(logs[0].status).toBe("sent");
    expect(logs[0].previewUrl).toContain("ethereal.email");
  });

  it("POST /api/events handles user.login, renders all variables, and logs 'sent'", async () => {
    const tpl = await Template.create({
      name: "Login Security Alert",
      subject: "New sign-in to your account, {{name}}",
      htmlBody:
        "<p>Hi {{name}}, sign-in from {{device}} in {{location}} at {{loginTime}}. Wasn't you? Reset your password immediately.</p>"
    });
    await Trigger.create({
      name: "Send Login Security Alert",
      eventName: "user.login",
      templateId: tpl._id,
      isActive: true,
      condition: null
    });

    const payload = {
      eventName: "user.login",
      metadata: {
        email: "security@example.com",
        name: "Raghava",
        device: "Chrome on Windows",
        location: "Visakhapatnam, IN",
        loginTime: "2026-12-20 00:30 IST"
      }
    };

    const res = await request(app).post("/api/events").send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.matchedCount).toBe(1);
    expect(res.body.data.results[0].status).toBe("sent");
    expect(res.body.data.results[0].renderedSubject).toBe(
      "New sign-in to your account, Raghava"
    );
    expect(res.body.data.results[0].missingVariables).toEqual([]);
    expect(res.body.data.results[0].previewUrl).toContain("ethereal.email");

    expect(sendEmail).toHaveBeenCalledTimes(1);
    const emailArg = sendEmail.mock.calls[0][0];
    expect(emailArg.to).toBe("security@example.com");
    expect(emailArg.subject).toBe("New sign-in to your account, Raghava");
    expect(emailArg.html).toContain("Raghava");
    expect(emailArg.html).toContain("Chrome on Windows");
    expect(emailArg.html).toContain("Visakhapatnam, IN");
    expect(emailArg.html).toContain("2026-12-20 00:30 IST");

    const logs = await DeliveryLog.find({ eventName: "user.login" });
    expect(logs).toHaveLength(1);
    expect(logs[0].status).toBe("sent");
    expect(logs[0].renderedSubject).toBe("New sign-in to your account, Raghava");
    expect(logs[0].previewUrl).toContain("ethereal.email");
  });

  it("POST /api/events logs status 'failed' without crashing when SMTP throws", async () => {
    sendEmail.mockRejectedValueOnce(new Error("SMTP connection refused"));

    const tpl = await Template.create({
      name: "Failure Alert",
      subject: "Hello {{name}}",
      htmlBody: "<p>Hi {{name}}</p>"
    });
    await Trigger.create({
      name: "Trigger With Failing SMTP",
      eventName: "user.signup",
      templateId: tpl._id,
      isActive: true
    });

    const res = await request(app)
      .post("/api/events")
      .send({
        eventName: "user.signup",
        metadata: { email: "fail@example.com", name: "Aarav" }
      });

    expect(res.status).toBe(200);
    expect(res.body.data.results[0].status).toBe("failed");
    expect(res.body.data.results[0].reason).toBe("SMTP connection refused");

    const logs = await DeliveryLog.find({});
    expect(logs).toHaveLength(1);
    expect(logs[0].status).toBe("failed");
    expect(logs[0].errorMessage).toBe("SMTP connection refused");
  });

  it("POST /api/events skips inactive triggers and unmet conditions with zero sends", async () => {
    const tpl = await Template.create({
      name: "Alert",
      subject: "Alert",
      htmlBody: "<p>Alert</p>"
    });
    await Trigger.create([
      {
        name: "Inactive Trigger",
        eventName: "credits.low",
        templateId: tpl._id,
        isActive: false
      },
      {
        name: "Condition Trigger",
        eventName: "credits.low",
        templateId: tpl._id,
        isActive: true,
        condition: { field: "credits", operator: "lt", value: 10 }
      }
    ]);

    const res = await request(app)
      .post("/api/events")
      .send({
        eventName: "credits.low",
        metadata: { email: "aarav@example.com", credits: 50 }
      });

    expect(res.status).toBe(200);
    expect(res.body.data.matchedCount).toBe(2);
    expect(res.body.data.results.every((r) => r.status === "skipped")).toBe(true);
    expect(sendEmail).not.toHaveBeenCalled();

    const logs = await DeliveryLog.find({});
    expect(logs).toHaveLength(2);
    expect(logs.every((l) => l.status === "skipped")).toBe(true);
  });

  it("GET /api/stats returns accurate aggregated counts", async () => {
    await DeliveryLog.create([
      { eventName: "user.signup", recipientEmail: "a@test.com", status: "sent" },
      { eventName: "user.signup", recipientEmail: "b@test.com", status: "sent" },
      { eventName: "credits.low", recipientEmail: "c@test.com", status: "failed" },
      { eventName: "credits.low", recipientEmail: "d@test.com", status: "skipped" }
    ]);

    const res = await request(app).get("/api/stats");
    expect(res.status).toBe(200);
    expect(res.body.data.totalDeliveries).toBe(4);
    expect(res.body.data.sent).toBe(2);
    expect(res.body.data.failed).toBe(1);
    expect(res.body.data.skipped).toBe(1);
    expect(res.body.data.successRate).toBe(66.7);
    expect(res.body.data.byEvent).toHaveLength(2);
  });
});
