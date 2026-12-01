import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadEnvironment } from "./env.mjs";
import { createSeedSql } from "./seed.mjs";

test("creates private random credentials once and keeps them across runs", (context) => {
  const dir = mkdtempSync(join(tmpdir(), "anabada-local-env-"));
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  const dev = join(dir, ".env.dev");
  const stage = join(dir, ".env.stage");

  const first = loadEnvironment(dev, "dev");
  assert.match(first.JWT_SECRET, /^[a-f0-9]{64}$/u);
  assert.equal(first.ANABADA_DEV_LOGIN, "1");
  assert.equal(first.SOLVED_AC_CLIENT_ID, "");
  assert.equal(first.WEBHOOK_URL, "");
  assert.equal(statSync(dev).mode & 0o777, 0o600);
  assert.deepEqual(loadEnvironment(dev, "dev"), first);

  const other = loadEnvironment(stage, "stage");
  assert.notEqual(other.DB_PASSWORD, first.DB_PASSWORD);
  assert.notEqual(other.JWT_SECRET, first.JWT_SECRET);
  assert.equal(other.ANABADA_DEV_LOGIN, undefined);
});

test("retains existing credentials and rejects incomplete files", (context) => {
  const dir = mkdtempSync(join(tmpdir(), "anabada-local-invalid-env-"));
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, ".env.dev");
  writeFileSync(file, "DB_PASSWORD=existing\nJWT_SECRET=short\n");
  assert.throws(() => loadEnvironment(file, "dev"), /JWT_SECRET/u);
  assert.equal(readFileSync(file, "utf8"), "DB_PASSWORD=existing\nJWT_SECRET=short\n");
});

test("produces repeatable synthetic SQL without reading local environment values", () => {
  const seed = createSeedSql();
  assert.equal(createSeedSql(), seed);
  assert.match(seed, /USE boj_bada;/u);
  assert.match(seed, /데모 회원/u);
  assert.match(seed, /\(8000001, 80001, 'anabada-local-member'\)/u);
  assert.match(seed, /\(8000002, 80002, 'anabada-local-admin'\)/u);
});
