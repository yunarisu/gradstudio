import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

/**
 * Create a Nodemailer SMTP transport from validated environment config.
 */
export function createMailerTransport() {
  const transportOptions = {
    host: env.smtp.host,
    port: env.smtp.port,
    secure: false,
  };

  if (env.smtp.user) {
    transportOptions.auth = {
      user: env.smtp.user,
      pass: env.smtp.pass,
    };
  }

  return nodemailer.createTransport(transportOptions);
}

/**
 * Send an email through the configured SMTP server.
 */
export async function sendMail({ to, subject, text, html }) {
  const transport = createMailerTransport();
  return transport.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });
}
