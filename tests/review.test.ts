import { afterAll, afterEach, beforeAll, expect, jest, setDefaultTimeout, test } from "bun:test";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Each test starts several Pi stand-ins and runs git a dozen times: about 5 s on Windows, over 20 s on a busy machine.
setDefaultTimeout(60_000);
const root = mkdtempSync(join(tmpdir(), "kkachi-test-"));
const repo = join(root, "memory"), data = join(root, "data"), bare = join(root, "remote");
const journal = join(data, "conversation.jsonl"), marker = join(data, "review-started");
const idle = 30 * 60_000;
let review: typeof import("../src/review"), turns: typeof import("../src/turn"), library: typeof import("../src/librarian");
// On Windows the real Pi is a .cmd launcher, which rejects multi-line arguments; the stand-in mirrors that.
const win = process.platform === "win32";
// Git lives in the memory service (its own process); core reaches it through kkachi.mcp.json.
// A port the OS has free: a fixed range met other servers on this machine (another checkout's mock),
// and then the service could not listen while the test talked to whatever answered there.
const memoryPort = (() => { const s = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() }); const p = s.port; s.stop(true); return p; })();
const mcpConfig = join(root, "kkachi.mcp.json");
const env = {
  KKACHI_MEMORY_DIR: repo, KKACHI_DATA_DIR: data, KKACHI_PI_BIN: join(root, win ? "pi.cmd" : "pi"),
  KKACHI_MCP_CONFIG: mcpConfig, KKACHI_MEMORY_PORT: String(memoryPort), KKACHI_INTERNAL_TOKEN: "test-internal-token",
  KKACHI_MEMORY_SYNC: "1", // these tests read the commits from the bare remote
};
let memoryService: ReturnType<typeof Bun.spawn>;
const original = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
function git(cwd: string, ...args: string[]) {
  const p = Bun.spawnSync(["git", ...args], { cwd });
  if (p.exitCode) throw Error(p.stderr.toString());
  return p.stdout.toString().trim();
}
// A review, then the librarian: two Pi runs and a dozen git runs, so 5 s was too short on Windows. 40 s stays
// under the test timeout, so a miss fails here instead of cutting off a test that keeps running.
async function until(f: () => boolean) {
  for (const end = Date.now() + 40_000; Date.now() < end; await Bun.sleep(20)) if (f()) return;
  throw new Error("timed out waiting for review");
}
function enqueue(user: string) { review.recordTurn({ t: new Date().toISOString(), user, reply: "", saved: [] }); }
function reviewAfterIdle(user: string) {
  jest.useFakeTimers();
  enqueue(user);
  jest.advanceTimersByTime(idle);
  jest.useRealTimers();
}

beforeAll(async () => {
  Object.assign(process.env, env);
  mkdirSync(repo); git(repo, "init", "-b", "main");
  git(repo, "config", "user.name", "Test"); git(repo, "config", "user.email", "test@example.org");
  writeFileSync(join(repo, "AGENTS.md"), "# Test notes\n");
  git(repo, "add", "."); git(repo, "commit", "-m", "seed");
  git(root, "init", "--bare", bare); git(repo, "remote", "add", "origin", bare); git(repo, "push", "-u", "origin", "main");
  if (win) {
    copyFileSync(join(import.meta.dir, "fixtures/review-pi.mjs"), join(root, "pi.mjs"));
    writeFileSync(env.KKACHI_PI_BIN, `@"${process.execPath}" "%~dp0pi.mjs" %*\r\n`);
  } else {
    copyFileSync(join(import.meta.dir, "fixtures/review-pi.mjs"), env.KKACHI_PI_BIN); chmodSync(env.KKACHI_PI_BIN, 0o700);
  }
  writeFileSync(mcpConfig, JSON.stringify({ servers: { memory: { url: `http://127.0.0.1:${memoryPort}/mcp` } } }));
  memoryService = Bun.spawn([process.execPath, join(import.meta.dir, "..", "services", "memory", "server.ts")], { env: { ...process.env }, stdout: "pipe", stderr: "inherit" });
  // Ready when it says it listens; if it exits first (port taken), fail here rather than test someone else's server.
  const stdout = memoryService.stdout as ReadableStream<Uint8Array>, reader = stdout.getReader(), decoder = new TextDecoder();
  for (let out = ""; !out.includes("listening");) {
    const { value, done } = await reader.read();
    if (done) throw new Error(`memory service exited (${await memoryService.exited}) before listening`);
    out += decoder.decode(value, { stream: true });
  }
  void (async () => { while (!(await reader.read()).done); })(); // keep reading its log so it never blocks on a full pipe
  review = await import("../src/review"); turns = await import("../src/turn"); library = await import("../src/librarian");
});
afterEach(async () => {
  jest.useRealTimers(); await review.cancelReview(); await library.tidyIdle();
  for (const path of [marker, journal, join(data, "hold"), join(data, "invalid")]) rmSync(path, { force: true });
});
afterAll(async () => {
  const pid = join(data, "test-pi.pid");
  if (existsSync(pid)) process.kill(Number(readFileSync(pid, "utf8")));
  memoryService.kill(); await memoryService.exited;
  for (const [k, v] of Object.entries(original)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  for (let i = 0; ; i++) { // Windows: the killed stand-in may hold its cwd for a moment
    try { rmSync(root, { recursive: true, force: true }); break; } catch (err) { if (i >= 50) throw err; await Bun.sleep(100); }
  }
});

test("reset the countdown on the next turn, then commit, push and catalog the missing note", async () => {
  jest.useFakeTimers();
  enqueue("hello"); jest.advanceTimersByTime(idle - 1);
  await turns.runTurn("I prefer green tea", () => {});
  expect(JSON.parse(readFileSync(journal, "utf8").trim().split("\n")[1])).toMatchObject({ user: "I prefer green tea", reply: "answer", saved: [] });
  jest.advanceTimersByTime(idle - 1);
  expect(existsSync(marker)).toBe(false);
  jest.advanceTimersByTime(1); jest.useRealTimers();
  await until(() => existsSync(join(data, "librarian.json")));
  expect(existsSync(journal)).toBe(false);
  expect(git(bare, "log", "--format=%s", "main").split("\n")).toEqual(["kkachi: 정리 — 목록 갱신", "kkachi: 대화 정리 — 차 취향 검토", "seed"]);
  expect(git(bare, "show", "main:tea.md")).toContain("Green tea.");
});

test("an overdue journal survives a restart; a no-op review makes no review commit", async () => {
  const head = git(repo, "rev-parse", "HEAD");
  const last = new Date(Date.now() - idle - 1000);
  writeFileSync(journal, JSON.stringify({ t: last.toISOString(), user: "hello", reply: "hi", saved: [] }) + "\n");
  utimesSync(journal, last, last);
  review.resumeReviews();
  await until(() => existsSync(marker) && !existsSync(journal));
  expect(git(repo, "rev-parse", "HEAD")).toBe(head);
});

test("an interrupted search reaches idle review without a save request; an unchanged note needs no second commit", async () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    jest.useFakeTimers();
    await turns.runTurn("[test 429] find listings", () => {});
    const entry = readFileSync(journal, "utf8");
    expect(JSON.parse(entry).issue).toBe("search_rate_limit");
    expect(entry).not.toContain("private provider detail");
    jest.advanceTimersByTime(idle); jest.useRealTimers();
    await until(() => !existsSync(journal));
    await review.cancelReview(); await library.tidyIdle();
  }
  expect(git(bare, "rev-list", "--count", "main", "--", "search.md")).toBe("1");
}, 120_000); // two turns and two reviews

test("the stop button: a turn being answered ends as stopped; one still waiting its turn never reaches Pi", async () => {
  const events: import("../src/turn").TurnEvent[] = [];
  const answering = turns.runTurn("[test hold] a long job", (e) => events.push(e));
  await until(() => events.some((e) => e.type === "delta"));
  await turns.stopTurn();
  await answering;
  expect(events.map((e) => e.type)).toEqual(["delta", "sentence", "done"]);
  expect(events.at(-1)).toMatchObject({ type: "done", commit: null, stopped: true });
  events.length = 0;
  const waiting = turns.runTurn("never asked", (e) => events.push(e));
  await turns.stopTurn(); // before it has synced the notes and reached Pi
  await waiting;
  expect(events).toEqual([{ type: "done", sources: [], changed: [], titles: {}, commit: null, stopped: true }]);
  await turns.stopTurn(); // nothing going on: nothing to stop
});

test("reject edits to repo rules and keep the batch for retry", async () => {
  writeFileSync(join(data, "invalid"), "");
  const head = git(repo, "rev-parse", "HEAD");
  reviewAfterIdle("hello");
  await until(() => existsSync(marker) && !existsSync(readFileSync(marker, "utf8")));
  expect(git(repo, "rev-parse", "HEAD")).toBe(head);
  expect(existsSync(journal)).toBe(true);
  expect(git(repo, "status", "--porcelain")).toBe("");
});

test("a new turn cancels a worker mid-edit, preserves pending turns and leaves user files alone", async () => {
  writeFileSync(join(data, "hold"), "");
  reviewAfterIdle("I prefer green tea");
  await until(() => existsSync(marker));
  const worktree = readFileSync(marker, "utf8"), personal = join(repo, "unrelated.txt");
  expect(worktree).not.toBe(repo);
  writeFileSync(personal, "manual change");
  await review.cancelReview(); // first operation of a foreground turn, before it edits the repo
  expect(readFileSync(personal, "utf8")).toBe("manual change");
  expect(existsSync(worktree)).toBe(false);
  expect(readFileSync(journal, "utf8")).toContain("green tea");
  rmSync(personal);
});
