import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import db from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";

export async function registerUser(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 10);
  const stmt = db.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)");
  const result = stmt.run(email, passwordHash);
  return result.lastInsertRowid;
}

export async function loginUser(email: string, password: string) {
  const stmt = db.prepare("SELECT * FROM users WHERE email = ?");
  const user = stmt.get(email) as any;

  if (!user) return null;

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return null;

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
  return { token, userId: user.id };
}

export function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: number };
  } catch {
    return null;
  }
}
