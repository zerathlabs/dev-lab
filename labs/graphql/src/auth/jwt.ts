import { jwtVerify, SignJWT } from "jose";
import { env } from "../env.js";

const secretKey = new TextEncoder().encode(env.JWT_SECRET);

export type TokenPayload = {
  userId: number;
  email: string;
  role: "USER" | "ADMIN";
};

export async function signJwt(payload: TokenPayload, expiresIn = "7d"): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey);
}

export async function verifyJwt(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return {
      userId: payload.userId as number,
      email: payload.email as string,
      role: payload.role as "USER" | "ADMIN",
    };
  }
  catch {
    return null;
  }
}
