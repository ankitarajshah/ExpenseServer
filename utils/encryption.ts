import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

// Only used for Plaid access tokens right now — those are bank-credential-
// equivalent secrets and must never sit in the database (or in a client
// response) in plaintext. Key comes from PLAID_TOKEN_ENCRYPTION_KEY, a
// 32-byte value hex-encoded, same "generate with node -e crypto..." pattern
// already used for JWT_ACCESS_SECRET in .env.example.
const getKey = (): Buffer => {
  const hex = process.env.PLAID_TOKEN_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error("PLAID_TOKEN_ENCRYPTION_KEY is not set.");
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== 32) {
    throw new Error("PLAID_TOKEN_ENCRYPTION_KEY must be a 32-byte (64 hex character) value.");
  }
  return key;
};

// Stored as iv:authTag:ciphertext, each hex-encoded, so decrypt has
// everything it needs from the one column without a separate iv/tag column.
export const encrypt = (plainText: string): string => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${ciphertext.toString("hex")}`;
};

export const decrypt = (payload: string): string => {
  const [ivHex, authTagHex, ciphertextHex] = payload.split(":");
  if (!ivHex || !authTagHex || !ciphertextHex) {
    throw new Error("Malformed encrypted payload.");
  }
  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  const plainText = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]);
  return plainText.toString("utf8");
};
