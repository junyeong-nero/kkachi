// Signing in to an OAuth MCP server with Pi's own sign-in, for the servers `pi mcp login` takes as signed
// in: Google's Workspace servers answer initialize and tools/list without a token (401 only on
// tools/call), so Pi's login connects, says "Already signed in" and stores nothing. Pi has no command
// that signs in regardless, so this runs what `pi mcp login` runs after that check: signInMcpServer and
// Pi's credential store, from the installed Pi's dist/extensions/mcp/oauth.js (not a public API: a Pi
// that moves it gets a clear error). The tokens go to <agent dir>/mcp-auth.json, where Pi's connections
// read them. Run as its own process, like `pi mcp login` (src/mcp-login.ts):
//   bun src/mcp-signin.ts <server> [seconds]   with PI_CODING_AGENT_DIR and KKACHI_PI_BIN
// It prints the page to open, waits for the browser on its 127.0.0.1 callback and exits 0 once signed in.
// No config import: src/config.ts wants the notes repo, and this runs without it.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const PKG = ["@earendil-works", "pi-coding-agent"];

/** The installed Pi package that `piBin` runs: Pi's own installer, npm on Windows or elsewhere, or the package's bin itself. */
export function piPackageDir(piBin: string): string | undefined {
  let dir: string;
  try { dir = dirname(realpathSync(Bun.which(piBin) ?? piBin)); } catch { return; }
  const managed = join(dir, "..", "install"); // Pi's installer: <home>/.pi/agent/bin/pi, install/current-version beside bin
  let version = "";
  try { version = readFileSync(join(managed, "current-version"), "utf8").trim(); } catch {}
  const candidates = [
    ...(version ? [join(managed, "releases", version, "node_modules", ...PKG)] : []),
    join(dir, "node_modules", ...PKG),              // npm on Windows: pi.cmd beside node_modules
    join(dir, "..", "lib", "node_modules", ...PKG), // npm elsewhere: bin/pi beside lib/node_modules
  ];
  for (let d = dir; d !== dirname(d); d = dirname(d)) candidates.push(d); // a symlink into the package's dist
  return candidates.find((c) => { try { return JSON.parse(readFileSync(join(c, "package.json"), "utf8")).name === PKG.join("/"); } catch { return false; } });
}

type PiOAuth = {
  signInMcpServer(o: { serverUrl: string; store: unknown; settings: object; prompt: { showAuthorizationUrl(u: URL): void; promptForRedirectUrl(s: AbortSignal): Promise<string | undefined> }; signal?: AbortSignal }): Promise<void>;
  McpOAuthCredentialStore: new () => { forServer(name: string, url: string): unknown };
};
export const PI_MOVED = "설치된 Pi 에서 로그인 기능을 찾지 못했어요. Pi 가 바뀌었다면 까치도 맞춰 고쳐야 해요";
export async function piOAuth(piBin: string): Promise<PiOAuth> {
  const pkg = piPackageDir(piBin);
  const file = pkg && join(pkg, "dist", "extensions", "mcp", "oauth.js");
  const m = file && existsSync(file) ? await import(pathToFileURL(file).href).catch(() => null) : null;
  if (typeof m?.signInMcpServer !== "function" || typeof m?.McpOAuthCredentialStore !== "function") throw new Error(PI_MOVED);
  return m;
}

/** Whether Pi has tokens for a server, read from mcp-auth.json under the keys Pi uses (storeKeys in Pi's oauth.js). */
export function hasTokens(agentDir: string, name: string, url: string) {
  try {
    const all = JSON.parse(readFileSync(join(agentDir, "mcp-auth.json"), "utf8"));
    const key = String(new URL(url));
    const tokens = (all[`mcp__${name.replace(/-/g, "_")}|${key}`] ?? all[key])?.tokens;
    return !!(tokens?.access_token || tokens?.refresh_token);
  } catch { return false; }
}

if (import.meta.main) {
  const [name, seconds = "900"] = process.argv.slice(2);
  try {
    const agentDir = process.env.PI_CODING_AGENT_DIR;
    if (!agentDir || !name) throw new Error("usage: PI_CODING_AGENT_DIR=… bun src/mcp-signin.ts <server> [seconds]");
    let entry: any;
    try { entry = JSON.parse(readFileSync(join(agentDir, "mcp.json"), "utf8")).mcpServers?.[name]; } catch {}
    if (!entry?.url) throw new Error("주소로 붙인 서버가 아니에요");
    const pi = await piOAuth(process.env.KKACHI_PI_BIN ?? "pi");
    // The settings Pi's connection gives its own sign-in (oauthSettings in Pi's runtime.js). A secret is used
    // as written: Kkachi writes them so, not as ${NAME} or !command.
    const { authServerMetadataUrl, ...oauth } = entry.oauth ?? {};
    await pi.signInMcpServer({
      serverUrl: entry.url, store: new pi.McpOAuthCredentialStore().forServer(name, entry.url),
      settings: { ...oauth, ...(authServerMetadataUrl ? { authServerMetadataUrl: new URL(authServerMetadataUrl) } : {}) },
      prompt: {
        showAuthorizationUrl: (u) => console.log(u.href),
        // only the callback finishes it: the phone's pasted address is opened on it (src/mcp-login.ts)
        promptForRedirectUrl: (signal) => new Promise((done) => (signal.aborted ? done(undefined) : signal.addEventListener("abort", () => done(undefined), { once: true }))),
      },
      signal: AbortSignal.timeout(Number(seconds) * 1000),
    });
    console.log(`Signed in to MCP server "${name}".`);
    process.exit(0); // the sign-in's time limit would keep it waiting
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  }
}
