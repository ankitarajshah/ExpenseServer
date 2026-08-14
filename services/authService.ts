import crypto from "crypto";
import bcrypt from "bcrypt";
import { Op, UniqueConstraintError } from "sequelize";
import sequelize from "../config/sequelize";
import { User } from "../models/user";
import { RefreshToken } from "../models/refreshtoken";
import { AppError } from "../utils/AppError";
import { signAccessToken, generateRefreshToken, hashToken } from "../utils/jwt";
import { sendMail } from "../config/mailer";
import { logger } from "../utils/logger";
import * as SystemSettingService from "./systemSettingService";

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10);
const REFRESH_DAYS = parseInt(process.env.JWT_REFRESH_EXPIRES_IN_DAYS || "7", 10);
const REFRESH_DAYS_REMEMBER = parseInt(
  process.env.JWT_REFRESH_EXPIRES_IN_REMEMBER_DAYS || "30",
  10
);
const DAY_MS = 24 * 60 * 60 * 1000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// Computed once at startup, never against a real user's data — its only
// purpose is to give login() a bcrypt.compare() to run for the "no such
// user" branch, so that branch takes roughly the same time as the "wrong
// password" branch instead of returning almost instantly and leaking which
// emails have accounts via response timing.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString("hex"),
  SALT_ROUNDS
);

const toSafeUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

interface SessionMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
}

export const register = async (data: { name: string; email: string; password: string }) => {
  if (!(await SystemSettingService.isRegistrationEnabled())) {
    throw new AppError("Registration is currently disabled.", 403);
  }

  const existing = await User.findOne({ where: { email: data.email } });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const rawEmailVerificationToken = crypto.randomBytes(32).toString("hex");
  const emailVerificationExpires = new Date(Date.now() + DAY_MS);

  let user: User;
  try {
    user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      // Hashed the same way as passwordResetToken — the raw value only
      // ever lives in the emailed link, never at rest.
      emailVerificationToken: hashToken(rawEmailVerificationToken),
      emailVerificationExpires,
    });
  } catch (error) {
    // The findOne check above is only a fast-path optimization, not the
    // real guarantee — two concurrent registrations with the same email
    // can both pass it before either has written a row. The unique index
    // on email is the actual guarantee, so a race that reaches it must
    // still surface as the intended 409, not an unhandled 500.
    if (error instanceof UniqueConstraintError) {
      throw new AppError("An account with this email already exists.", 409);
    }
    throw error;
  }

  const verifyUrl = `${CLIENT_URL}/verify-email/${rawEmailVerificationToken}`;
  // Deliberately not awaited: registration has already succeeded (the
  // user row is written), so nothing about the response should depend on
  // how long mail delivery takes. Awaiting it here previously made the
  // request take seconds instead of milliseconds whenever the SMTP
  // provider was slow, which also produced a login()-style timing
  // side-channel — see forgotPassword() for the identical fix.
  sendMail({
    to: user.email,
    subject: "Verify your DailyExp account",
    html: `<p>Hi ${user.name},</p><p>Verify your email to finish setting up your account:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in 24 hours.</p>`,
  }).catch((error) => {
    logger.error("Failed to send verification email", { error, userId: user.id });
  });

  return toSafeUser(user);
};

export const verifyEmail = async (token: string) => {
  const user = await User.findOne({
    where: {
      emailVerificationToken: hashToken(token),
      emailVerificationExpires: { [Op.gt]: new Date() },
    },
  });

  if (!user) {
    throw new AppError("Invalid or expired verification link.", 400);
  }

  // Deliberately NOT clearing emailVerificationToken/Expires here. This is a
  // GET route, so mail clients/security gateways that prefetch links can (and
  // do) consume it before the real user clicks — clearing the token on first
  // use meant that prefetch left the real user with a 400 "invalid or expired
  // link" on the exact link they were emailed. Leaving the token valid until
  // its natural expiry makes a repeat visit idempotent instead: it re-matches,
  // re-sets isEmailVerified (already true — a no-op), and returns success
  // both times. Unlike a password-reset token, replaying this isn't a
  // meaningful risk — the only state it can set is a boolean already true.
  user.isEmailVerified = true;
  await user.save();

  return toSafeUser(user);
};

export const login = async (
  data: { email: string; password: string; rememberMe?: boolean },
  meta: SessionMeta
) => {
  const user = await User.findOne({ where: { email: data.email } });
  // Deliberately identical error for "no such user" and "wrong password"
  // — a different message for each would let an attacker enumerate which
  // emails have accounts. The message alone isn't enough, though: without
  // running a bcrypt.compare() of comparable cost in the "no such user"
  // branch too, that branch returns in ~1ms while a real wrong-password
  // attempt takes ~60ms, and the gap itself is the enumeration signal.
  const passwordMatches = await bcrypt.compare(
    data.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH
  );
  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password.", 401);
  }

  // Checked only after the password has already been verified, so an
  // attacker without the correct password never learns "this account
  // exists but is unverified" — they just see the same generic 401 as
  // any other wrong-password attempt.
  if (!user.isEmailVerified) {
    throw new AppError("Please verify your email before logging in.", 403);
  }

  // Same placement logic as the isEmailVerified check above — only after
  // the password has already been verified, so an attacker without the
  // correct password never learns "this account exists but is deactivated."
  if (!user.isActive) {
    throw new AppError("This account has been deactivated.", 403);
  }

  const accessToken = signAccessToken({ id: user.id, role: user.role });
  const { token: refreshToken, tokenHash } = generateRefreshToken();
  const days = data.rememberMe ? REFRESH_DAYS_REMEMBER : REFRESH_DAYS;
  const expiresAt = new Date(Date.now() + days * DAY_MS);

  await RefreshToken.create({
    userId: user.id,
    tokenHash,
    expiresAt,
    userAgent: meta.userAgent ?? null,
    ipAddress: meta.ipAddress ?? null,
  });

  return { user: toSafeUser(user), accessToken, refreshToken, refreshExpiresAt: expiresAt };
};

export const refresh = async (rawToken: string, meta: SessionMeta) => {
  const tokenHash = hashToken(rawToken);

  // Two truly concurrent refresh calls presenting the same token used to
  // both read `revokedAt: null` before either had written anything, both
  // pass the check, and both create a new child session — forking one
  // token into two live siblings and breaking the single-child invariant
  // reuse-detection depends on. A `SELECT ... FOR UPDATE` row lock inside
  // a transaction fully serializes the two calls instead: the second one
  // blocks here until the first's entire rotation — including creating
  // its new child row — has committed, so by the time it reads
  // `revokedAt` it's guaranteed to see the first call's outcome, and its
  // own "revoke every session" sweep is guaranteed to catch that new
  // child too.
  //
  // The transaction body returns an outcome instead of throwing directly:
  // throwing inside `sequelize.transaction()` rolls the transaction back,
  // which would silently undo the "revoke every session" write we most
  // need to keep on the reuse path. Committing first and only then
  // throwing (below) keeps that write durable.
  const result = await sequelize.transaction(async (transaction) => {
    const existing = await RefreshToken.findOne({
      where: { tokenHash },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!existing) {
      return { outcome: "invalid" as const };
    }

    if (existing.revokedAt) {
      // This token was already rotated away once before — presenting it
      // again means either a replay attack, a stolen/leaked token, or the
      // losing side of a concurrent race. Treat it as a compromise signal
      // and kill every session for this user (including any child the
      // winning side of a race just created) rather than trusting the
      // request.
      logger.error("Refresh token reuse detected — revoking all sessions", {
        userId: existing.userId,
      });
      await RefreshToken.update(
        { revokedAt: new Date() },
        { where: { userId: existing.userId, revokedAt: null }, transaction }
      );
      return { outcome: "reuse" as const };
    }

    if (existing.expiresAt.getTime() < Date.now()) {
      return { outcome: "expired" as const };
    }

    const user = await User.findByPk(existing.userId, { transaction });
    if (!user) {
      return { outcome: "no-user" as const };
    }

    // Deactivation-enforcement is normally handled by setUserActive(false)
    // revoking every refresh token up front, so this branch should rarely
    // fire — but that revoke sweep is the ONLY thing standing between a
    // deactivated account and an indefinitely-refreshable session. Checking
    // again here, on data already loaded for this request, costs nothing
    // and removes the single-point-of-failure.
    if (!user.isActive) {
      return { outcome: "inactive" as const };
    }

    // Rotate: revoke the presented token and issue a new one, preserving
    // the original session's remaining "remember me" duration rather than
    // resetting it back to the short default on every refresh.
    const originalDurationMs = existing.expiresAt.getTime() - existing.createdAt.getTime();
    existing.revokedAt = new Date();
    await existing.save({ transaction });

    const { token: newRefreshToken, tokenHash: newTokenHash } = generateRefreshToken();
    const newExpiresAt = new Date(Date.now() + originalDurationMs);

    await RefreshToken.create(
      {
        userId: user.id,
        tokenHash: newTokenHash,
        expiresAt: newExpiresAt,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
      },
      { transaction }
    );

    const accessToken = signAccessToken({ id: user.id, role: user.role });

    return {
      outcome: "success" as const,
      user: toSafeUser(user),
      accessToken,
      refreshToken: newRefreshToken,
      refreshExpiresAt: newExpiresAt,
    };
  });

  switch (result.outcome) {
    case "invalid":
      throw new AppError("Invalid refresh token.", 401);
    case "reuse":
      throw new AppError("Session invalidated. Please log in again.", 401);
    case "expired":
      throw new AppError("Refresh token expired. Please log in again.", 401);
    case "no-user":
      throw new AppError("Account no longer exists.", 401);
    case "inactive":
      throw new AppError("This account has been deactivated.", 403);
    case "success":
      return result;
  }
};

export const logout = async (rawToken: string) => {
  // Hard-delete rather than soft-revoke (contrast with rotation, which
  // sets revokedAt and keeps the row for reuse detection). If a stale
  // browser tab tries to refresh with this token after a legitimate
  // logout, it must land in the plain "no such token" branch of
  // refresh() — not the "this token was already rotated away" branch,
  // which treats reuse as a compromise signal and revokes every other
  // session for the user. A normal logout shouldn't nuke your other devices.
  const tokenHash = hashToken(rawToken);
  await RefreshToken.destroy({ where: { tokenHash } });
};

export const forgotPassword = async (email: string) => {
  const user = await User.findOne({ where: { email } });
  // Always behave the same whether or not the account exists, so the
  // response can't be used to enumerate registered emails.
  if (!user) {
    return;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetToken = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${CLIENT_URL}/reset-password/${rawToken}`;
  try {
    await sendMail({
      to: user.email,
      subject: "Reset your DailyExp password",
      html: `<p>Hi ${user.name},</p><p>Reset your password using the link below:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>`,
    });
  } catch (error) {
    logger.error("Failed to send password reset email", { error, userId: user.id });
  }
};

export const resetPassword = async (rawToken: string, newPassword: string) => {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    where: {
      passwordResetToken: tokenHash,
      passwordResetExpires: { [Op.gt]: new Date() },
    },
  });

  if (!user) {
    throw new AppError("Invalid or expired reset link.", 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  // A password reset means any previously-issued session should no
  // longer be trusted — force every device to log in again.
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId: user.id, revokedAt: null } }
  );
};

export const listSessions = async (userId: string) => {
  const sessions = await RefreshToken.findAll({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
    attributes: ["id", "userAgent", "ipAddress", "createdAt", "expiresAt"],
    order: [["createdAt", "DESC"]],
  });
  return sessions;
};

export const revokeSession = async (userId: string, sessionId: string) => {
  const session = await RefreshToken.findOne({
    where: { id: sessionId, userId },
  });
  if (!session) {
    throw new AppError("Session not found.", 404);
  }
  // Hard-delete, same reasoning as logout() — a user intentionally
  // signing a device out remotely shouldn't cause that device's next
  // refresh attempt to look like token theft and cascade into revoking
  // every other session too.
  await session.destroy();
};
