import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const preview = new URL("../../seeds/preview.sql", import.meta.url);

export function createSeedSql() {
  return `-- Generated from synthetic fixtures. Apply after database-migrator.
USE boj_bada;
${readFileSync(preview, "utf8")}
START TRANSACTION;
INSERT INTO solved_ac_accounts (solved_ac_id, user_id, solved_ac_handle) VALUES
  (8000001, 80001, 'anabada-local-member'),
  (8000002, 80002, 'anabada-local-admin')
ON DUPLICATE KEY UPDATE solved_ac_handle = VALUES(solved_ac_handle);
INSERT IGNORE INTO admin_users (user_id) VALUES (80002);
COMMIT;

CREATE TABLE IF NOT EXISTS anabada.local_fixture_state (
  name VARCHAR(32) PRIMARY KEY
);
INSERT IGNORE INTO anabada.local_fixture_state (name) VALUES ('anabada-demo');
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = resolve(process.argv[2] ?? ".local/demo.sql");
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, createSeedSql());
  console.log(output);
}
