import { describe, expect, it } from "vitest";
import { signJwt, verifyJwt } from "../src/auth/jwt.js";
import { app } from "../src/index.js";

describe("GraphQL & Hono Server Suite", () => {
  it("GET / should return service info", async () => {
    const res = await app.request("/");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveProperty("status", "OK");
    expect(data).toHaveProperty("service", "@dev-lab/graphql");
  });

  it("POST /graphql should execute introspection query", async () => {
    const res = await app.request("/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: "{ __typename }",
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveProperty("data.__typename", "Query");
  });

  it("JWT Auth helpers should sign and verify tokens", async () => {
    const token = await signJwt({ userId: 42, email: "test@devlab.io", role: "ADMIN" }, "1h");
    expect(typeof token).toBe("string");

    const payload = await verifyJwt(token);
    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe(42);
    expect(payload?.email).toBe("test@devlab.io");
    expect(payload?.role).toBe("ADMIN");
  });
});
