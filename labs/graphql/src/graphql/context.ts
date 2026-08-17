import type { PostgresDatabase } from "@dev-lab/db";
import type { YogaInitialContext } from "graphql-yoga";
import type { Kysely } from "kysely";
import type { TokenPayload } from "../auth/jwt.js";
import { pgDb } from "@dev-lab/db";
import { verifyJwt } from "../auth/jwt.js";
import { createUserLoader } from "./modules/user/user.loader.js";

export type GraphQLContext = {
  db: Kysely<PostgresDatabase>;
  currentUser: TokenPayload | null;
  loaders: {
    userLoader: ReturnType<typeof createUserLoader>;
  };
  requireAuth: () => TokenPayload;
  requireRole: (role: "USER" | "ADMIN") => TokenPayload;
};

export async function createGraphQLContext(initialContext: YogaInitialContext): Promise<GraphQLContext> {
  const authHeader = initialContext.request.headers.get("authorization");
  let currentUser: TokenPayload | null = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    currentUser = await verifyJwt(token);
  }

  const loaders = {
    userLoader: createUserLoader(),
  };

  const requireAuth = (): TokenPayload => {
    if (!currentUser) {
      throw new Error("Unauthorized: Authentication token is required.");
    }
    return currentUser;
  };

  const requireRole = (role: "USER" | "ADMIN"): TokenPayload => {
    const user = requireAuth();
    if (user.role !== role && user.role !== "ADMIN") {
      throw new Error(`Forbidden: Required role "${role}"`);
    }
    return user;
  };

  return {
    db: pgDb,
    currentUser,
    loaders,
    requireAuth,
    requireRole,
  };
}
