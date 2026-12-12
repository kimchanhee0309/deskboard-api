import { describe, expect, it, jest } from "@jest/globals";
import express from "express";
import request from "supertest";

import app from "../dist/app.js";
import { env } from "../dist/config/env.js";
import { errorHandler } from "../dist/middlewares/error-handler.js";

describe("API 기본 동작", () => {
  it("상태 확인 API가 정상 응답한다", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        status: "ok",
        service: "deskboard-api",
      },
    });

    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("등록되지 않은 경로는 404를 반환한다", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("잘못된 JSON은 400을 반환한다", async () => {
    const response = await request(app)
      .post("/api/unknown")
      .set("Content-Type", "application/json")
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  it("큰 요청 본문은 413을 반환한다", async () => {
    const response = await request(app)
      .post("/api/unknown")
      .send({
        content: "a".repeat(11 * 1024),
      });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("허용한 웹 출처의 preflight에 응답한다", async () => {
    const response = await request(app)
      .options("/api/health")
      .set("Origin", env.frontendOrigin)
      .set("Access-Control-Request-Method", "GET");

    expect(response.status).toBe(204);

    expect(response.headers["access-control-allow-origin"]).toBe(
      env.frontendOrigin,
    );
  });

  it("허용하지 않은 웹 출처를 거절한다", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted.example");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ORIGIN_NOT_ALLOWED");
  });

  it("예상하지 못한 오류의 내부 정보를 응답에 노출하지 않는다", async () => {
    const failingApp = express();

    failingApp.get("/failure", () => {
      throw new Error("SECRET=must-not-be-exposed");
    });

    failingApp.use(errorHandler);

    const spy = jest.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await request(failingApp).get("/failure");

      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe("INTERNAL_SERVER_ERROR");
      expect(response.text).not.toContain("SECRET");
    } finally {
      spy.mockRestore();
    }
  });
});
