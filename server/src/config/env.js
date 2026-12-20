import dotenv from "dotenv";

dotenv.config();

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === "") return fallback;
  return String(value).toLowerCase() === "true";
};

const parseOrigins = (raw) =>
  String(raw || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  CLIENT_URLS: parseOrigins(
    process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || "http://localhost:5173"
  ),
  MONGODB_URI: process.env.MONGODB_URI || "",
  MONGODB_TEST_URI: process.env.MONGODB_TEST_URI || "",
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: parseBoolean(process.env.SMTP_SECURE, false),
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM: process.env.SMTP_FROM || '"Email Automation" <no-reply@example.com>'
};

export const validateEnv = ({ requireMongo = true } = {}) => {
  const missing = [];
  if (requireMongo && !env.MONGODB_URI) {
    missing.push("MONGODB_URI");
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. Copy server/.env.example to server/.env and fill in values.`
    );
  }
};
