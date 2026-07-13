import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");

  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, storedPassword: string) {
  const [algorithm, salt, hash] = storedPassword.split("$");

  if (algorithm !== "scrypt" || !salt || !hash) {
    return false;
  }

  const storedHash = Buffer.from(hash, "hex");
  const candidateHash = scryptSync(password, salt, KEY_LENGTH);

  if (storedHash.length !== candidateHash.length) {
    return false;
  }

  return timingSafeEqual(storedHash, candidateHash);
}
