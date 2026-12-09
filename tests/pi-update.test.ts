// Updating Pi from 설정 (src/pi-update.ts) with a stand-in `pi`: the version before and after, Kkachi's own
// agent dir for the packages, one update at a time, and a failure in words.
import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { currentPiUpdate, piVersion, startPiUpdate } from "../src/pi-update";

setDefaultTimeout(30_000);
const root = mkdtempSync(join(tmpdir(), "kkachi-pi-update-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const win = process.platform === "win32";

// A `pi` that says its version from version.txt and, on `update`, writes the next one and what it was asked
function piBin(dir: string, fail = false) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "version.txt"), "1.0.0");
  writeFileSync(join(dir, "pi.mjs"), `
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const v = join(${JSON.stringify(dir)}, "version.txt"), args = process.argv.slice(2);
if (args[0] === "--version") console.log(readFileSync(v, "utf8"));
else if (args[0] === "update") {
  ${fail ? `console.error("npm error\\nnetwork unreachable"); process.exit(1);` : ""}
  await new Promise((r) => setTimeout(r, 300));
  writeFileSync(join(${JSON.stringify(dir)}, "asked.json"), JSON.stringify({ args, agentDir: process.env.PI_CODING_AGENT_DIR, cwd: process.cwd() }));
  writeFileSync(v, "1.1.0");
}`);
  const bin = join(dir, win ? "pi.cmd" : "pi");
  if (win) writeFileSync(bin, `@"${process.execPath}" "%~dp0pi.mjs" %*\r\n`);
  else { writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pi.mjs" "$@"\n`); chmodSync(bin, 0o700); }
  return bin;
}
const until = async (ok: () => boolean) => { for (let i = 0; i < 200 && !ok(); i++) await Bun.sleep(50); };

test("updates Pi and Kkachi's packages, once at a time, then says the new version", async () => {
  const dir = join(root, "ok"), agentDir = join(root, "agent");
  mkdirSync(agentDir, { recursive: true });
  const pi = piBin(dir);
  expect(await piVersion(pi, agentDir)).toBe("1.0.0");
  let restarted = 0;
  const first = await startPiUpdate(pi, agentDir, () => restarted++);
  expect(first).toMatchObject({ step: "running", before: "1.0.0" });
  expect(await startPiUpdate(pi, agentDir, () => restarted++)).toBe(first); // the one running, not a second
  await until(() => currentPiUpdate()?.step !== "running");
  expect(currentPiUpdate()).toMatchObject({ step: "done", before: "1.0.0", after: "1.1.0" });
  expect(restarted).toBe(1);
  const asked = JSON.parse(await Bun.file(join(dir, "asked.json")).text());
  expect(asked.args).toEqual(["update", "--all", "--no-approve"]);
  expect(asked.agentDir).toBe(agentDir);
});

test("a failed update says why and starts nothing again", async () => {
  const dir = join(root, "fail"), agentDir = join(root, "agent");
  let restarted = 0;
  await startPiUpdate(piBin(dir, true), agentDir, () => restarted++);
  await until(() => currentPiUpdate()?.step !== "running");
  expect(currentPiUpdate()).toMatchObject({ step: "error", error: "network unreachable" });
  expect(restarted).toBe(0);
});

test("a Pi that is not there has no version", async () => {
  expect(await piVersion(join(root, "no-such-pi"), root)).toBe("");
});
