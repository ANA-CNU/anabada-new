import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { compareSourceSnapshots, readSourceSnapshot } from "./verification-source.mjs";

test("compares source bytes and paths with HEAD and ignores generated files", (context) => {
  const directory = mkdtempSync(join(tmpdir(), "anabada-source-test-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: directory, stdio: "pipe" });
  const write = (file, contents) => writeFileSync(join(directory, file), contents);

  git("init", "--quiet", "--object-format=sha1");
  git("config", "core.autocrlf", "false");
  write(".gitignore", ".env*\nreport.png\n");
  write("source.txt", "first\n");
  git("add", "--", ".gitignore", "source.txt");
  git("-c", "user.name=Verification fixture", "-c", "user.email=fixture@example.invalid",
    "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "fixture");
  const clean = readSourceSnapshot(directory);
  assert.match(clean.fingerprint, /^[a-f0-9]{64}$/u);
  assert.equal(clean.matchesHead, true);

  write(".env", "ignored local credential fixture\n");
  write("report.png", "ignored artifact fixture\n");
  assert.deepEqual(readSourceSnapshot(directory), clean);

  write("source.txt", "second\n");
  const edited = readSourceSnapshot(directory);
  assert.equal(edited.head, clean.head);
  assert.equal(edited.matchesHead, false);
  assert.equal(compareSourceSnapshots(clean, edited), "changed");
  git("add", "--", "source.txt");
  assert.deepEqual(readSourceSnapshot(directory), edited);

  write("source.txt", "first\n");
  assert.equal(readSourceSnapshot(directory).matchesHead, true);
  write("새 파일.txt", "untracked source\n");
  const added = readSourceSnapshot(directory);
  assert.equal(added.matchesHead, false);
  assert.equal(compareSourceSnapshots(clean, added), "changed");
  rmSync(join(directory, "새 파일.txt"));

  rmSync(join(directory, "source.txt"));
  const deleted = readSourceSnapshot(directory);
  assert.equal(deleted.matchesHead, false);
  assert.equal(compareSourceSnapshots(clean, deleted), "changed");
  assert.equal(compareSourceSnapshots(deleted, deleted), "unchanged");
});

test("reports an unavailable comparison when a snapshot cannot be read", () => {
  assert.equal(compareSourceSnapshots({ fingerprint: null }, { fingerprint: "value" }), "unavailable");
});
