import crypto from "crypto";
import { User } from "../../models";
import { AppError } from "../../middleware/errorHandler";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../utils/token";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../../lib/mailer";
import { RegisterInput, LoginInput } from "./auth.schema";

export const registerUser = async (input: RegisterInput) => {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new AppError("Email already in use", 409);

  const user = new User({
    name: input.name,
    email: input.email,
    passwordHash: input.password, // pre-save hook hashes it
    role: input.role,
  });

  const verificationToken = user.generateVerificationToken();
  await user.save();

  await sendVerificationEmail(user.email, user.name, verificationToken);

  return { id: user._id, name: user.name, email: user.email, role: user.role };
};

export const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({ email: input.email }).select(
    "+passwordHash",
  );
  if (!user || !user.isActive) throw new AppError("Invalid credentials", 401);

  const valid = await user.comparePassword(input.password);
  if (!valid) throw new AppError("Invalid credentials", 401);

  if (!user.isVerified)
    throw new AppError("Please verify your email before logging in", 403);

  const accessToken = signAccessToken(user.id, user.role);
  const refreshToken = signRefreshToken(user.id, user.role);

  return {
    accessToken,
    refreshToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  };
};

export const verifyEmail = async (rawToken: string) => {
  const hashed = crypto.createHash("sha256").update(rawToken).digest("hex");

  const user = await User.findOne({
    verificationToken: hashed,
    verificationTokenExpiry: { $gt: new Date() },
  }).select("+verificationToken +verificationTokenExpiry");

  if (!user) throw new AppError("Invalid or expired verification link", 400);

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpiry = undefined;
  await user.save();
};

export const sendVerificationEmailAgain = async (email: string) => {
  const user = await User.findOne({ email });
  if (!user) throw new AppError("User not found", 404);

  const verificationToken = user.generateVerificationToken();
  await user.save();
  await sendVerificationEmail(user.email, user.name, verificationToken);
};

export const forgotPassword = async (email: string) => {
  const user = await User.findOne({ email });
  // Always return success to prevent email enumeration
  if (!user) return;

  const token = user.generatePasswordResetToken();
  await user.save();
  await sendPasswordResetEmail(user.email, user.name, token);
};

export const resetPassword = async (rawToken: string, newPassword: string) => {
  const hashed = crypto.createHash("sha256").update(rawToken).digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpiry: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpiry +passwordHash");

  if (!user) throw new AppError("Invalid or expired reset link", 400);

  user.passwordHash = newPassword; // pre-save hook re-hashes
  user.passwordResetToken = undefined;
  user.passwordResetExpiry = undefined;
  await user.save();
};

export const refreshAccessToken = async (rawRefreshToken: string) => {
  const payload = verifyRefreshToken(rawRefreshToken);

  const user = await User.findById(payload.userId).select("isActive role");
  if (!user || !user.isActive) throw new AppError("Account not found", 401);

  return { accessToken: signAccessToken(user.id, user.role) };
};
