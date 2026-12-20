import { env, validateEnv } from "../src/config/env.js";
import { connectDB, disconnectDB } from "../src/config/db.js";
import { Template } from "../src/models/Template.js";
import { Trigger } from "../src/models/Trigger.js";

const SEED_TEMPLATES = [
  {
    name: "Welcome Email",
    subject: "Welcome to {{appName}}, {{name}}!",
    htmlBody: `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">
    <h2 style="color: #0f172a; margin-top: 0;">Welcome aboard, {{name}}!</h2>
    <p>Thanks for signing up for <strong>{{appName}}</strong>. Your workspace is ready to go.</p>
    <p>If you have any questions, just reply to this email.</p>
    <p style="margin-top: 24px; color: #64748b; font-size: 13px;">— The {{appName}} Team</p>
  </body>
</html>`
  },
  {
    name: "Low Credits Alert",
    subject: "Hi {{name}}, your credits are low ({{credits}} left)",
    htmlBody: `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">
    <h2 style="color: #b45309; margin-top: 0;">Running low on credits</h2>
    <p>Hi {{name}},</p>
    <p>You currently have <strong>{{credits}} credits</strong> remaining in your account. Top up soon to avoid any interruption in your automations.</p>
    <p style="margin-top: 24px; color: #64748b; font-size: 13px;">— Billing Notifications</p>
  </body>
</html>`
  },
  {
    name: "Order Receipt",
    subject: "Receipt for order #{{orderId}} ({{amount}})",
    htmlBody: `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">
    <h2 style="color: #047857; margin-top: 0;">Payment confirmed</h2>
    <p>Hi {{name}},</p>
    <p>Thank you for your order <strong>#{{orderId}}</strong> totaling <strong>{{amount}}</strong>.</p>
    <p style="margin-top: 24px; color: #64748b; font-size: 13px;">— Orders Team</p>
  </body>
</html>`
  },
  {
    name: "Login Security Alert",
    subject: "New sign-in to your account, {{name}}",
    htmlBody: `<!doctype html>
<html>
  <body style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">
    <h2 style="color: #0f172a; margin-top: 0;">New sign-in detected</h2>
    <p>Hi {{name}},</p>
    <p>We noticed a new sign-in to your account with the following details:</p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin: 16px 0;">
      <p style="margin: 4px 0;"><strong>Device:</strong> {{device}}</p>
      <p style="margin: 4px 0;"><strong>Location:</strong> {{location}}</p>
      <p style="margin: 4px 0;"><strong>Time:</strong> {{loginTime}}</p>
    </div>
    <p style="color: #b91c1c; font-weight: 600;">Wasn't you? Reset your password immediately and review your active sessions.</p>
    <p style="margin-top: 24px; color: #64748b; font-size: 13px;">— Account Security Team</p>
  </body>
</html>`
  }
];

const SEED_TRIGGERS = [
  {
    name: "Send Welcome on Signup",
    eventName: "user.signup",
    templateName: "Welcome Email",
    isActive: true,
    condition: null
  },
  {
    name: "Notify Low Credits",
    eventName: "credits.low",
    templateName: "Low Credits Alert",
    isActive: true,
    condition: {
      field: "credits",
      operator: "lt",
      value: 10
    }
  },
  {
    name: "Send Order Receipt",
    eventName: "order.completed",
    templateName: "Order Receipt",
    isActive: true,
    condition: null
  },
  {
    name: "Send Login Security Alert",
    eventName: "user.login",
    templateName: "Login Security Alert",
    isActive: true,
    condition: null
  }
];

const seed = async () => {
  validateEnv({ requireMongo: true });
  await connectDB(env.MONGODB_URI);

  const templateMap = new Map();

  for (const data of SEED_TEMPLATES) {
    let template = await Template.findOne({ name: data.name });
    if (!template) {
      template = await Template.create(data);
      console.log(`Created template: ${template.name} [${template.variables.join(", ")}]`);
    } else {
      template.subject = data.subject;
      template.htmlBody = data.htmlBody;
      await template.save();
      console.log(`Updated template: ${template.name} [${template.variables.join(", ")}]`);
    }
    templateMap.set(template.name, template._id);
  }

  for (const data of SEED_TRIGGERS) {
    const templateId = templateMap.get(data.templateName);
    const existing = await Trigger.findOne({ name: data.name, eventName: data.eventName });
    if (!existing) {
      await Trigger.create({
        name: data.name,
        eventName: data.eventName,
        templateId,
        isActive: data.isActive,
        condition: data.condition
      });
      console.log(`Created trigger: ${data.name} (${data.eventName})`);
    } else {
      console.log(`Trigger already exists: ${data.name} (${data.eventName})`);
    }
  }

  console.log("Seed completed successfully.");
  await disconnectDB();
};

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await disconnectDB();
  process.exit(1);
});
