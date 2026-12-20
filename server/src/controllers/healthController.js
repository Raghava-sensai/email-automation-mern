import { getDBStatus } from "../config/db.js";
import { getEmailProvider, verifyEmailTransporter } from "../services/emailService.js";

export const getHealth = (_req, res) => {
  const database = getDBStatus();
  const isHealthy = database === "connected";
  res.status(isHealthy ? 200 : 503).json({
    ok: isHealthy,
    status: isHealthy ? "healthy" : "degraded",
    database,
    emailProvider: getEmailProvider(),
    timestamp: new Date().toISOString()
  });
};

export const getSmtpHealth = async (_req, res) => {
  try {
    const result = await verifyEmailTransporter();
    res.status(200).json({
      ok: true,
      status: "verified",
      emailProvider: result.emailProvider,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      status: "unreachable",
      emailProvider: getEmailProvider(),
      message: err.message || "SMTP verification failed",
      timestamp: new Date().toISOString()
    });
  }
};
