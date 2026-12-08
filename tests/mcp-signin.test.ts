// Signing in to OAuth MCP servers (src/mcp-signin.ts, src/mcp-login.ts) without the network: finding the
// installed Pi, reading Pi's tokens, the sign-in `pi mcp login` skips for servers that list their tools
// without a token (Google's), and the scopes Google's servers ask for.
import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasTokens, PI_MOVED, piPackageDir } from "../src/mcp-signin";

setDefaultTimeout(30_000); // Pi stand-ins and Bun processes; on Windows each takes a while
const root = mkdtempSync(join(tmpdir(), "kkachi-signin-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const win = process.platform === "win32";
const put = (path: string, text: string) => { mkdirSync(join(path, ".."), { recursive: true }); writeFileSync(path, text); };
const pkgJson = JSON.stringify({ name: "@earendil-works/pi-coding-agent", version: "9.9.9" });
const PKG = ["node_modules", "@earendil-works", "pi-coding-agent"];
// A `pi` in `dir` that runs `script` with Bun, the way Pi's own launchers run it with Node
function piBin(dir: string, script: string) {
  put(join(dir, "pi.mjs"), script);
  const bin = join(dir, win ? "pi.cmd" : "pi");
  if (win) writeFileSync(bin, `@"${process.execPath}" "%~dp0pi.mjs" %*\r\n`);
  else { writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pi.mjs" "$@"\n`); chmodSync(bin, 0o700); }
  return bin;
}

test("finds the Pi that pi runs: Pi's own installer, npm beside the command, or nothing", () => {
  const managed = join(root, "home", ".pi", "agent");
  const bin = piBin(join(managed, "bin"), "");
  put(join(managed, "install", "current-version"), "9.9.9\n");
  put(join(managed, "install", "releases", "9.9.9", ...PKG, "package.json"), pkgJson);
  expect(piPackageDir(bin)).toBe(join(managed, "install", "releases", "9.9.9", ...PKG));

  const npm = join(root, "npm");
  put(join(npm, ...PKG, "package.json"), pkgJson);
  expect(piPackageDir(piBin(npm, ""))).toBe(join(npm, ...PKG));

  expect(piPackageDir(piBin(join(root, "lonely"), ""))).toBeUndefined();
  expect(piPackageDir(join(root, "no-such-pi"))).toBeUndefined();
});

test("signed in is Pi's tokens for that server, under its name and address or the old address-only key", () => {
  const dir = join(root, "tokens"), url = "https://gmailmcp.googleapis.com/mcp/v1";
  expect(hasTokens(dir, "gmail", url)).toBe(false); // no file yet
  put(join(dir, "mcp-auth.json"), JSON.stringify({
    [`mcp__google_calendar|https://calendarmcp.googleapis.com/mcp/v1`]: { tokens: { access_token: "a", refresh_token: "r" } },
    [`mcp__gmail|${url}`]: { codeVerifier: "v" }, // a sign-in that never finished
    "https://drivemcp.googleapis.com/mcp/v1": { tokens: { refresh_token: "r" } },
  }));
  expect(hasTokens(dir, "google-calendar", "https://calendarmcp.googleapis.com/mcp/v1")).toBe(true);
  expect(hasTokens(dir, "gmail", url)).toBe(false);
  expect(hasTokens(dir, "google-drive", "https://drivemcp.googleapis.com/mcp/v1")).toBe(true);
  expect(hasTokens(dir, "google-calendar", "https://other.example/mcp")).toBe(false);
});

// The installed Pi's sign-in module, stood in for: it shows a page whose redirect_uri is its own callback,
// and saves tokens once the browser comes back to it with the code. Settings are written down to check.
const FAKE_OAUTH = `
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const file = () => join(process.env.PI_CODING_AGENT_DIR, "mcp-auth.json");
const read = () => { try { return JSON.parse(readFileSync(file(), "utf8")); } catch { return {}; } };
export class McpOAuthCredentialStore {
  forServer(name, url) {
    const key = "mcp__" + name.replace(/-/g, "_") + "|" + new URL(url);
    return { save: (state) => writeFileSync(file(), JSON.stringify({ ...read(), [key]: state })) };
  }
}
export async function signInMcpServer({ serverUrl, store, settings, prompt, signal }) {
  writeFileSync(join(process.env.PI_CODING_AGENT_DIR, "settings-seen.json"), JSON.stringify({ serverUrl, settings }));
  const code = await new Promise((done) => {
    const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch(req) { done(new URL(req.url).searchParams.get("code")); setTimeout(() => server.stop(true)); return new Response("ok"); } });
    prompt.showAuthorizationUrl(new URL("https://accounts.example/auth?redirect_uri=" + encodeURIComponent("http://127.0.0.1:" + server.port + "/callback")));
    prompt.promptForRedirectUrl(signal);
  });
  store.save({ tokens: { access_token: "at-" + code, refresh_token: "rt" } });
}
`;
// \`pi mcp login\` as Pi 1.7.0 does it for a server that lists its tools without a token
const ALREADY = `console.log('Already signed in to MCP server "' + process.argv[4] + '" (3 tools).');`;

async function signInThroughKkachi(name: string, pi: string, agentDir: string) {
  const p = Bun.spawn([process.execPath, "-e", `
    const m = await import("./src/mcp-login");
    const shown = await m.startMcpLogin(${JSON.stringify(name)}, () => {}) && await m.mcpLoginShown();
    const out = { shown };
    if (shown?.step === "open") {
      const back = new URL(shown.url).searchParams.get("redirect_uri") + "?code=c1&state=s";
      out.answered = await m.answerMcpLogin(back);
    }
    console.log(JSON.stringify(out));
    process.exit(0);
  `], {
    cwd: join(import.meta.dir, ".."), stdout: "pipe", stderr: "inherit",
    env: { ...process.env, KKACHI_MEMORY_DIR: root, KKACHI_DATA_DIR: root, KKACHI_AGENT_DIR: agentDir, KKACHI_PI_BIN: pi },
  });
  return JSON.parse(await new Response(p.stdout).text());
}
mkdirSync(join(root, ".git"), { recursive: true }); // src/config.ts wants a notes repo

test("a server pi mcp login calls signed in without tokens is signed in with Pi's own sign-in", async () => {
  const dir = join(root, "chain"), agentDir = join(dir, "agent"), url = "https://gmailmcp.googleapis.com/mcp/v1";
  const pi = piBin(dir, ALREADY);
  put(join(dir, ...PKG, "package.json"), pkgJson);
  put(join(dir, ...PKG, "dist", "extensions", "mcp", "oauth.js"), FAKE_OAUTH);
  put(join(agentDir, "mcp.json"), JSON.stringify({ mcpServers: { gmail: { url, oauth: { clientId: "id", clientSecret: "secret", scope: "s1 s2" }, kkachi: "google" } } }));
  const r = await signInThroughKkachi("gmail", pi, agentDir);
  expect(r.shown).toMatchObject({ name: "gmail", step: "open", url: expect.stringContaining("https://accounts.example/auth") });
  expect(r.answered).toEqual({ name: "gmail", step: "done", url: r.shown.url });
  expect(hasTokens(agentDir, "gmail", url)).toBe(true);
  expect(JSON.parse(readFileSync(join(agentDir, "settings-seen.json"), "utf8"))).toEqual({ serverUrl: url, settings: { clientId: "id", clientSecret: "secret", scope: "s1 s2" } });
});

test("with tokens already stored, pi mcp login's word is enough; a Pi without the sign-in module says so", async () => {
  const dir = join(root, "stored"), agentDir = join(dir, "agent"), url = "https://mcp.notion.com/mcp";
  const pi = piBin(dir, ALREADY);
  put(join(agentDir, "mcp.json"), JSON.stringify({ mcpServers: { notion: { url }, gmail: { url: "https://gmailmcp.googleapis.com/mcp/v1" } } }));
  put(join(agentDir, "mcp-auth.json"), JSON.stringify({ [`mcp__notion|${url}`]: { tokens: { access_token: "a" } } }));
  expect((await signInThroughKkachi("notion", pi, agentDir)).shown).toEqual({ name: "notion", step: "done" });
  expect((await signInThroughKkachi("gmail", pi, agentDir)).shown).toEqual({ name: "gmail", step: "error", error: PI_MOVED });
});

// With the installed Pi's own module (skipped without one), against a stand-in for Google's sign-in on
// 127.0.0.1: guards the internal module Kkachi imports, and the token keys hasTokens reads.
test.skipIf(!piPackageDir("pi"))("the installed Pi's sign-in asks for the configured scopes and stores tokens Kkachi reads", async () => {
  const agentDir = join(root, "real-pi"), seen: Record<string, string>[] = [];
  const google = Bun.serve({ port: 0, hostname: "127.0.0.1", async fetch(req) {
    const u = new URL(req.url), base = `http://127.0.0.1:${google.port}`;
    if (u.pathname.startsWith("/.well-known/oauth-protected-resource")) return Response.json({ resource: `${base}/mcp/v1`, authorization_servers: [base], scopes_supported: ["everything"] });
    if (u.pathname.startsWith("/.well-known/oauth-authorization-server")) return Response.json({ issuer: base, authorization_endpoint: `${base}/authorize`, token_endpoint: `${base}/token`, response_types_supported: ["code"], code_challenge_methods_supported: ["S256"] });
    if (u.pathname === "/token") { seen.push(Object.fromEntries(new URLSearchParams(await req.text()))); return Response.json({ access_token: "AT", refresh_token: "RT", token_type: "Bearer", expires_in: 3600 }); }
    return new Response("no", { status: 404 });
  } });
  try {
    const url = `http://127.0.0.1:${google.port}/mcp/v1`, scope = "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file";
    put(join(agentDir, "mcp.json"), JSON.stringify({ mcpServers: { "google-drive": { url, oauth: { clientId: "id", clientSecret: "secret", scope } } } }));
    const p = Bun.spawn([process.execPath, join(import.meta.dir, "..", "src", "mcp-signin.ts"), "google-drive", "20"], { env: { ...process.env, PI_CODING_AGENT_DIR: agentDir, KKACHI_PI_BIN: "pi" }, stdout: "pipe", stderr: "pipe" });
    const reader = p.stdout.pipeThrough(new TextDecoderStream()).getReader();
    let out = "";
    while (!/https?:\/\/\S+/.test(out)) { const { value, done } = await reader.read(); if (done) break; out += value; }
    const page = new URL(out.match(/https?:\/\/\S+/)?.[0] ?? `error: ${await new Response(p.stderr).text()}`);
    expect(page.searchParams.get("scope")).toBe(scope); // not the server's "everything"
    expect(page.searchParams.get("client_id")).toBe("id");
    await fetch(`${page.searchParams.get("redirect_uri")}?code=C&state=${page.searchParams.get("state")}`); // the browser coming back
    expect(await p.exited).toBe(0);
    expect(seen).toMatchObject([{ grant_type: "authorization_code", code: "C" }]);
    expect(hasTokens(agentDir, "google-drive", url)).toBe(true);
  } finally { google.stop(true); }
});

test("Google's servers each ask for the scopes Google documents for them", async () => {
  const p = Bun.spawn([process.execPath, "-e", `
    const { SUGGESTED } = await import("./src/mcp-servers");
    console.log(JSON.stringify(SUGGESTED.find((s) => s.id === "google").make({ clientId: "id", clientSecret: "secret", calendar: "on", gmail: "on", drive: "on" })));
  `], { cwd: join(import.meta.dir, ".."), stdout: "pipe", stderr: "inherit", env: { ...process.env, KKACHI_MEMORY_DIR: root, KKACHI_DATA_DIR: root } });
  const made = JSON.parse(await new Response(p.stdout).text());
  const scopes = (name: string) => made[name].oauth.scope.split(" ").map((s: string) => s.replace("https://www.googleapis.com/auth/", ""));
  expect(scopes("google-calendar")).toEqual(["calendar.calendarlist.readonly", "calendar.events.freebusy", "calendar.events.readonly", "calendar.events"]);
  expect(scopes("gmail")).toEqual(["gmail.readonly", "gmail.compose", "gmail.modify"]);
  expect(scopes("google-drive")).toEqual(["drive.readonly", "drive.file"]);
  expect(made.gmail.oauth).toMatchObject({ clientId: "id", clientSecret: "secret" });
  for (const name of Object.keys(made)) expect(made[name].oauth.scope).toMatch(/^(https:\/\/www\.googleapis\.com\/auth\/[\w.]+ ?)+$/);
});
