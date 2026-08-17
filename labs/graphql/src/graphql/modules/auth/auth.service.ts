import { pgDb } from "@dev-lab/db";
import { signJwt } from "../../../auth/jwt.js";

export const authService = {
  async register(input: { name: string; email: string; password: string }) {
    const password_hash = `hash_${input.password}`;

    const user = await pgDb
      .insertInto("users")
      .values({
        name: input.name,
        email: input.email,
        password_hash,
        role: "USER",
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    const token = await signJwt({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, user };
  },

  async login(input: { email: string; password: string }) {
    const user = await pgDb
      .selectFrom("users")
      .selectAll()
      .where("email", "=", input.email)
      .executeTakeFirst();

    if (!user || user.password_hash !== `hash_${input.password}`) {
      throw new Error("Invalid email or password.");
    }

    const token = await signJwt({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, user };
  },
};
