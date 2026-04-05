import nodemailer from "nodemailer";
import { env } from "../config/env";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export const sendMail = async (to: string, subject: string, html: string) => {
  await transporter.sendMail({ from: env.EMAIL_FROM, to, subject, html });
};

// ── Templates ─────────────────────────────────────────────────────────────────

export const sendVerificationEmail = (
  to: string,
  name: string,
  token: string,
) =>
  sendMail(
    to,
    "Verify your Threadly account",
    `<h2>Hi ${name},</h2>
     <p>Click the link below to verify your email. This link expires in 24 hours.</p>
     <a href="${env.CLIENT_URL}/verify-email?token=${token}" style="padding:12px 24px;background:#E94560;color:#fff;border-radius:6px;text-decoration:none;">Verify Email</a>`,
  );

export const sendPasswordResetEmail = (
  to: string,
  name: string,
  token: string,
) =>
  sendMail(
    to,
    "Reset your Threadly password",
    `<h2>Hi ${name},</h2>
     <p>Click the link below to reset your password. This link expires in 1 hour.</p>
     <a href="${env.CLIENT_URL}/reset-password?token=${token}" style="padding:12px 24px;background:#E94560;color:#fff;border-radius:6px;text-decoration:none;">Reset Password</a>
     <p>If you didn't request this, ignore this email.</p>`,
  );

export const sendSellerApprovalEmail = (
  to: string,
  name: string,
  approved: boolean,
  note?: string,
) =>
  sendMail(
    to,
    approved ? "🎉 Your store has been approved!" : "Store application update",
    `<h2>Hi ${name},</h2>
     ${
       approved
         ? `<p>Congratulations! Your store on Threadly has been <strong>approved</strong>. You can now start listing products.</p>`
         : `<p>Unfortunately your store application was <strong>not approved</strong> at this time.</p>${note ? `<p>Reason: ${note}</p>` : ""}`
     }`,
  );
