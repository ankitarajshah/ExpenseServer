import nodemailer, { Transporter } from "nodemailer";
import { logger } from "../utils/logger";

let transporterPromise: Promise<Transporter> | null = null;

const createTransporter = async (): Promise<Transporter> => {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // No real SMTP configured — use Ethereal's disposable test inbox. Emails
  // aren't actually delivered; sendMail() logs a preview URL instead.
  const testAccount = await nodemailer.createTestAccount();
  logger.info("Using Ethereal test SMTP account for email — nothing is really delivered", {
    user: testAccount.user,
  });
  return nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

const getTransporter = (): Promise<Transporter> => {
  if (!transporterPromise) {
    transporterPromise = createTransporter();
  }
  return transporterPromise;
};

export const sendMail = async (options: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> => {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || '"DailyExp" <no-reply@dailyexp.local>',
    to: options.to,
    subject: options.subject,
    html: options.html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    logger.info(`Email preview (Ethereal, not really delivered): ${previewUrl}`);
  }
};
