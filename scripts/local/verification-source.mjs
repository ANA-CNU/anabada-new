import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, fstatSync, lstatSync, openSync, readlinkSync, readSync, realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { root } from "./commands.mjs";

function git(directory, args) {
  const result = spawnSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 5000,
  });
  return result.status === 0 ? result.stdout : null;
}

function readEntry(path, buffer, objectFormat) {
  const stat = lstatSync(path);
  const kind = stat.isSymbolicLink() ? "symlink" : "file";
  const contentHash = createHash("sha256");
  const objectHash = createHash(objectFormat);
  if (kind === "symlink") {
    const target = readlinkSync(path, { encoding: "buffer" });
    contentHash.update(target);
    objectHash.update(`blob ${target.length}\0`).update(target);
  } else {
    if (!stat.isFile()) throw new Error("Unsupported source entry");
    const file = openSync(path, "r");
    try {
      objectHash.update(`blob ${stat.size}\0`);
      for (let length; (length = readSync(file, buffer)) > 0;) {
        const chunk = buffer.subarray(0, length);
        contentHash.update(chunk);
        objectHash.update(chunk);
      }
      const end = fstatSync(file);
      if (end.size !== stat.size || end.mtimeMs !== stat.mtimeMs || end.ctimeMs !== stat.ctimeMs) {
        throw new Error("Source changed while being read");
      }
    } finally {
      closeSync(file);
    }
  }
  return { kind, content: contentHash.digest("hex"), objectId: objectHash.digest("hex") };
}

export function readSourceSnapshot(directory = root) {
  const head = git(directory, ["rev-parse", "--verify", "HEAD"])?.trim() ?? null;
  const unavailable = { head, fingerprint: null, matchesHead: null };
  const paths = git(directory, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  const objectFormat = git(directory, ["rev-parse", "--show-object-format"])?.trim();
  if (paths === null || !["sha1", "sha256"].includes(objectFormat)) return unavailable;
  const tree = head ? git(directory, ["ls-tree", "-rz", head]) : null;
  const expected = new Map(tree?.split("\0").filter(Boolean).map((entry) => {
    const tab = entry.indexOf("\t");
    const [mode, , objectId] = entry.slice(0, tab).split(" ");
    return [entry.slice(tab + 1), { kind: mode === "120000" ? "symlink" : "file", objectId }];
  }));

  try {
    const base = realpathSync(directory);
    const digest = createHash("sha256");
    const buffer = Buffer.allocUnsafe(128 * 1024);
    let matchesHead = tree !== null;
    let count = 0;
    for (const name of [...new Set(paths.split("\0").filter(Boolean))].sort()) {
      const path = join(base, name);
      let entry;
      try {
        const parent = dirname(path);
        if (relative(parent, realpathSync(parent))) return unavailable;
        entry = readEntry(path, buffer, objectFormat);
      } catch (error) {
        if (error.code === "ENOENT" || error.code === "ENOTDIR") continue;
        throw error;
      }
      digest.update(JSON.stringify([name, entry.kind, entry.content]) + "\n");
      const committed = expected.get(name);
      if (entry.kind !== committed?.kind || entry.objectId !== committed?.objectId) matchesHead = false;
      count++;
    }
    return { head, fingerprint: digest.digest("hex"), matchesHead: tree === null ? null : matchesHead && count === expected.size };
  } catch {
    return unavailable;
  }
}

export function compareSourceSnapshots(before, after) {
  if (before.fingerprint === null || after.fingerprint === null) return "unavailable";
  return before.fingerprint === after.fingerprint ? "unchanged" : "changed";
}
