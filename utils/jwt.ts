import jwt from "jsonwebtoken";
import crypto from "crypto";

export interface AccessTokenPayload {
  id: string;
  role: "user" | "admin";
}

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET as string;
const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "15m";

export const signAccessToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES_IN } as jwt.SignOptions);
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  // Pin the allowed algorithm explicitly rather than trusting whatever the
  // token's own header claims — without this, jwt.verify() infers the
  // algorithm from the token itself, which is the shape of the classic
  // "alg confusion" attack class (e.g. an attacker-forged alg:none token).
  return jwt.verify(token, ACCESS_SECRET, { algorithms: ["HS256"] }) as AccessTokenPayload;
};

// Refresh tokens are opaque random strings, not JWTs — the raw value is
// handed to the client, but only a SHA-256 hash of it is ever persisted, so
// a DB read alone can never be used to impersonate a session.
export const generateRefreshToken = (): { token: string; tokenHash: string } => {
  const token = crypto.randomBytes(48).toString("hex");
  const tokenHash = hashToken(token);
  return { token, tokenHash };
};

export const hashToken = (token: string): string => {
  return crypto.createHash("sha256").update(token).digest("hex");
};
