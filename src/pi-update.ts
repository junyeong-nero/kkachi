// Updating the Pi that Kkachi runs over RPC (src/pi.ts), from 설정: `pi update --all` updates Pi itself
// and the packages in Kkachi's own Pi setup (the agent dir: the web search package), not the user's.
// One update at a time; the app asks for its state until it ends. No config import, for the tests.

export type PiUpdate = { step: "running" | "done" | "error"; before: string; after?: string; error?: string };
let update: PiUpdate | null = null;
export const currentPiUpdate = () => update;

const env = (agentDir: string) => ({ ...process.env, PI_CODING_AGENT_DIR: agentDir });

/** The installed Pi's version (`pi --version`), or "" when it does not answer. */
export async function piVersion(piBin: string, agentDir: string): Promise<string> {
  try {
    const p = Bun.spawn([piBin, "--version"], { env: env(agentDir), stdin: "ignore", stdout: "pipe", stderr: "ignore" });
    const out = await new Response(p.stdout).text();
    return (await p.exited) === 0 ? out.trim() : "";
  } catch { return ""; }
}

/** Start `pi update --all` unless one is running. done: it finished without an error, to start Pi again. */
export async function startPiUpdate(piBin: string, agentDir: string, done: () => void): Promise<PiUpdate> {
  if (update?.step === "running") return update;
  const u: PiUpdate = { step: "running", before: await piVersion(piBin, agentDir) };
  update = u;
  (async () => {
    // --no-approve: nothing asks to trust project files, as nobody is there to answer
    const p = Bun.spawn([piBin, "update", "--all", "--no-approve"], { cwd: agentDir, env: env(agentDir), stdin: "ignore", stdout: "pipe", stderr: "pipe" });
    const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    if (code !== 0) { u.step = "error"; u.error = ((err.trim() || out.trim()).split("\n").pop() || `pi update exited ${code}`).slice(0, 200); return; }
    u.after = await piVersion(piBin, agentDir);
    u.step = "done";
    done();
  })().catch((e) => { u.step = "error"; u.error = String((e as Error).message ?? e).slice(0, 200); });
  return u;
}
