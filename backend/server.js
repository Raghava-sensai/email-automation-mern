const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { PrismaClient } = require("@prisma/client");

const authRoutes = require("./routes/authRoutes");
const { errorMiddleware } = require("./middleware/errorMiddleware");

dotenv.config();

const app = express();
const prisma = new PrismaClient();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);

// Mock endpoints for the MVP dashboard (replacing the worker logic)
app.get("/api/triggers", async (req, res) => {
  try {
    const triggers = await prisma.trigger.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ ok: true, data: triggers, requestId: "req_" + Date.now() });
  } catch (err) {
    res.status(500).json({ ok: false, error: { message: err.message }, requestId: "req_" + Date.now() });
  }
});

app.get("/api/templates", async (req, res) => {
  try {
    const templates = await prisma.emailTemplate.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ ok: true, data: templates, requestId: "req_" + Date.now() });
  } catch (err) {
    res.status(500).json({ ok: false, error: { message: err.message }, requestId: "req_" + Date.now() });
  }
});

app.get("/api/logs", async (req, res) => {
  try {
    const logs = await prisma.emailLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ ok: true, data: logs, requestId: "req_" + Date.now() });
  } catch (err) {
    res.status(500).json({ ok: false, error: { message: err.message }, requestId: "req_" + Date.now() });
  }
});

// Error handling middleware
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
