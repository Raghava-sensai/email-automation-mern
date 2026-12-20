import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let cachedTransporter = null;
let cachedMode = null;

export const getEmailProvider = () => {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    return "smtp";
  }
  return "ethereal";
};

const getTransporter = async () => {
  if (cachedTransporter) {
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  if (getEmailProvider() === "smtp") {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
      }
    });
    cachedMode = "smtp";
    return { transporter: cachedTransporter, mode: cachedMode };
  }

  const testAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass
    }
  });
  cachedMode = "ethereal";
  return { transporter: cachedTransporter, mode: cachedMode };
};

export const verifyEmailTransporter = async () => {
  const { transporter, mode } = await getTransporter();
  await transporter.verify();
  return { ok: true, emailProvider: mode };
};

export const sendEmail = async ({ to, subject, html }) => {
  const { transporter, mode } = await getTransporter();

  const info = await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    html
  });

  const previewUrl = mode === "ethereal" ? nodemailer.getTestMessageUrl(info) || null : null;

  return {
    messageId: info.messageId || null,
    previewUrl,
    mode
  };
};

export const resetEmailTransporter = () => {
  cachedTransporter = null;
  cachedMode = null;
};
