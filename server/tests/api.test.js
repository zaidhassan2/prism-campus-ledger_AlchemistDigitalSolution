import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { app } from "../src/app.js";

describe("API Security & Protected Endpoints (Strict Supabase Auth)", () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("GET /health returns 200 and healthy status (public route)", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "feedesk-backend");
  });

  it("POST /api/v1/auth/login with old demo credentials returns 401 (demo fallback eliminated)", async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "teacher@feedesk.edu",
        password: "password123",
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, "INVALID_CREDENTIALS");
  });

  it("Requests with hardcoded/fake 'demo-token' are rejected with 401", async () => {
    const res = await fetch(`${baseUrl}/api/v1/students`, {
      headers: { Authorization: "Bearer demo-token" },
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  it("Requests with 'mock-jwt-token' are rejected with 401", async () => {
    const res = await fetch(`${baseUrl}/api/v1/vouchers`, {
      headers: { Authorization: "Bearer mock-jwt-12345" },
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  // Protected route verification (every route returns 401 without token)
  it("Protected route GET /api/v1/students returns 401 without token", async () => {
    const res = await fetch(`${baseUrl}/api/v1/students`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  it("Protected route GET /api/v1/vouchers returns 401 without token", async () => {
    const res = await fetch(`${baseUrl}/api/v1/vouchers`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  it("Protected route POST /api/v1/payments returns 401 without token", async () => {
    const res = await fetch(`${baseUrl}/api/v1/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        voucherId: "00000000-0000-0000-0000-000000000001",
        amount: 1000,
        paymentDate: "2026-11-14",
        paymentMethod: "Cash",
      }),
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  it("Protected route GET /api/v1/dashboard/summary returns 401 without token", async () => {
    const res = await fetch(`${baseUrl}/api/v1/dashboard/summary`);
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error.code, "UNAUTHENTICATED");
  });

  it("Unknown endpoints return 404 with structured error response", async () => {
    const res = await fetch(`${baseUrl}/api/v1/unknown-endpoint`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
