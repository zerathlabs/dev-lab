import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorMiddleware } from "../src/middleware/index.js";
import { tryCatch, TryCatch } from "../src/utils/try-catch.js";

describe("Express tryCatch / TryCatch Utility Suite", () => {
  it("should handle successful async route handlers without error", async () => {
    const app = express();
    app.get(
      "/async-success",
      tryCatch(async (_req, res) => {
        const data = await Promise.resolve({ success: true, message: "Async working" });
        res.json(data);
      }),
    );

    const res = await request(app).get("/async-success");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: "Async working" });
  });

  it("should catch async errors and forward them to errorMiddleware via next(err)", async () => {
    const app = express();
    app.get(
      "/async-error",
      TryCatch(async () => {
        await Promise.reject(new Error("Async Oracle Query Failed"));
      }),
    );
    app.use(errorMiddleware);

    const res = await request(app).get("/async-error");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      error: "Async Oracle Query Failed",
    });
  });
});
