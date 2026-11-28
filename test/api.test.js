import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_KEY = "test-secret";
const { default: app } = await import("../src/app.js");

let mongod, server, base, token;
const call = (path, { method = "GET", body, auth = true, redirect = "manual" } = {}) =>
  fetch(base + path, {
    method, redirect,
    headers: { "Content-Type": "application/json", ...(auth && token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await mongoose.disconnect(); await mongod.stop(); });

test("register, duplicate, login", async () => {
  assert.equal((await call("/register", { method: "POST", body: { username: "k", password: "secret1" } })).status, 201);
  assert.equal((await call("/register", { method: "POST", body: { username: "k", password: "secret1" } })).status, 409);
  assert.equal((await call("/login", { method: "POST", body: { username: "k", password: "wrong!!" } })).status, 401);
  const res = await call("/login", { method: "POST", body: { username: "k", password: "secret1" } });
  assert.equal(res.status, 200);
  token = (await res.json()).token;
  assert.ok(token);
});

test("auth required", async () => {
  assert.equal((await call("/url", { auth: false })).status, 401);
  assert.equal((await call("/test")).status, 200);
});

test("create, duplicate, validation", async () => {
  assert.equal((await call("/url", { method: "POST", body: { longurl: "https://example.com", slug: "ex" } })).status, 201);
  assert.equal((await call("/url", { method: "POST", body: { longurl: "https://example.com", slug: "ex" } })).status, 409);
  assert.equal((await call("/url", { method: "POST", body: { longurl: "not a url", slug: "bad" } })).status, 400);
  assert.equal((await call("/url", { method: "POST", body: { longurl: "https://a.com", slug: "login" } })).status, 400);
});

test("redirect, analytics, list, delete", async () => {
  const r = await call("/ex", { auth: false });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get("location"), "https://example.com/");
  assert.equal((await call("/nope", { auth: false })).status, 404);

  const a = await (await call("/url/ex/analytics")).json();
  assert.equal(a.clicks, 1);
  const list = await (await call("/url")).json();
  assert.equal(list[0].clicks, 1);

  assert.equal((await call("/url/ex", { method: "DELETE" })).status, 200);
  assert.equal((await call("/ex", { auth: false })).status, 404);
});

test("UI is served", async () => {
  const r = await call("/", { auth: false });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Shortly/);
});
