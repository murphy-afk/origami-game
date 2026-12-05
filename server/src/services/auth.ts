import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "../db.js";
import { HttpError } from "../http-error.js";

export type AuthUser = { id: number; username: string };
export type TokenPayload = { userId: number; username: string };

const TOKEN_LIFETIME = "7d";
const SALT_ROUNDS = 10;

function readJwtSecret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value) {
    throw new Error("JWT_SECRET is not set — add it to server/.env");
  }
  return new TextEncoder().encode(value);
}

const jwtSecret = readJwtSecret();

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "P2002"
  );
}

export async function register(username: string, password: string): Promise<AuthUser> {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const user = await prisma.user.create({ data: { username, passwordHash } });
    return { id: user.id, username: user.username };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, "Username already taken");
    }
    throw error;
  }
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    throw new HttpError(401, "Invalid username or password");
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, "Invalid username or password");
  }
  return { id: user.id, username: user.username };
}

export async function createToken(user: AuthUser): Promise<string> {
  return await new SignJWT({ username: user.username })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(TOKEN_LIFETIME)
    .sign(jwtSecret);
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, jwtSecret);
  const userId = Number(payload.sub);
  if (!Number.isInteger(userId)) {
    throw new HttpError(401, "Invalid token");
  }
  return { userId, username: String(payload.username ?? "") };
}
