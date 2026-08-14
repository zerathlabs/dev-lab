import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";

describe("Express App Base Suite", () => {
  it("GET / should respond with 200 OK and JSON message", async () => {
    const res = await request(app)
      .get("/")
      .set("Accept", "application/json")
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toEqual({
      status: "OK",
      service: "oracle-playground",
      message: "Oracle DB Playground API ready for testing",
    });
  });

  it("GET /non-existent-route should return 404 JSON error", async () => {
    const res = await request(app)
      .get("/non-existent-route")
      .set("Accept", "application/json")
      .expect("Content-Type", /json/)
      .expect(404);

    expect(res.body).toEqual({
      success: false,
      error: "Resource or endpoint not found",
    });
  });

  it("Uninitialized DB routes should trigger Centralized Error Handler gracefully", async () => {
    const res = await request(app)
      .get("/test-json")
      .set("Accept", "application/json")
      .expect("Content-Type", /json/)
      .expect(500);

    expect(res.body.success).toBe(false);
    expect(typeof res.body.error).toBe("string");
  });
});
