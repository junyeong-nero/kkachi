import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conversations, emptyTrash, fileOf, putBack, setAside, summaryOf, turnsOf } from "../src/conversations";

const msg = (role: string, content: unknown, extra: Record<string, unknown> = {}, t = "2026-11-27T02:31:40.000Z") =>
  JSON.stringify({ type: "message", id: Math.random().toString(36).slice(2), timestamp: t, message: { role, content, ...extra } });

const file = [
  JSON.stringify({ type: "session", version: 3, id: "s" }),
  msg("system", ""),
  msg("user", [{ type: "text", text: "[지금: 2026년 11월 27일 금요일 오전 11:31]\n오늘 날씨 어때?" }]),
  msg("assistant", [{ type: "text", text: "찾아볼게요." }, { type: "toolCall", id: "a", name: "web_search", arguments: {} }]),
  msg("toolResult", [{ type: "text", text: "..." }]),
  msg("assistant", [{ type: "text", text: "맑고 12도예요." }]),
  msg("user", [{ type: "text", text: "[지금: 2026년 11월 27일 금요일 오전 11:40] [기기: 오래된 아이폰, 개인 정보: 폰으로]\n불 꺼 줘" }], {}, "2026-11-27T02:40:00.000Z"),
  msg("assistant", [], { stopReason: "error" }),
  msg("user", [{ type: "image", data: "x", mimeType: "image/jpeg" }, { type: "text", text: "[지금: 오전 11:41]\n" }], {}, "2026-11-27T02:41:00.000Z"),
  '{"type":"message","cut sh', // a line cut short
].join("\n");

test("turns from a Pi session file: the words without Kkachi's header, the last reply, the device", () => {
  const turns = turnsOf(file);
  expect(turns).toEqual([
    { t: "2026-11-27T02:31:40.000Z", text: "오늘 날씨 어때?", photos: 0, reply: "맑고 12도예요." },
    { t: "2026-11-27T02:40:00.000Z", text: "불 꺼 줘", from: "오래된 아이폰", photos: 0, reply: "", failed: true },
    { t: "2026-11-27T02:41:00.000Z", text: "", photos: 1, reply: "" },
  ]);
  expect(summaryOf("s", turns)).toEqual({ id: "s", title: "오늘 날씨 어때?", t: "2026-11-27T02:41:00.000Z", turns: 3 });
  expect(summaryOf("e", [])).toBeNull();
});

test("notes attached to a message are read from its header, not left in its words", () => {
  const [turn] = turnsOf(msg("user", [{ type: "text", text: "[지금: 오전 11:50] [노트: areas/health/index.md, areas/health/치과.md]\n이거 정리해줘" }]));
  expect(turn.text).toBe("이거 정리해줘");
  expect(turn.notes).toEqual(["areas/health/index.md", "areas/health/치과.md"]);
  expect(turnsOf(msg("user", [{ type: "text", text: "[지금: 오전 11:51] [기기: 거실] [노트: a.md]\n여기" }]))[0]).toMatchObject({ from: "거실", notes: ["a.md"], text: "여기" });
});

test("대화 삭제: a conversation set aside is off the list, comes back with 되돌리기, and is gone when its time is up", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kkachi-conv-"));
  try {
    const said = (words: string) => msg("user", [{ type: "text", text: `[지금: 오전 11:31]\n${words}` }]);
    writeFileSync(join(dir, "a.jsonl"), said("첫 대화")); writeFileSync(join(dir, "b.jsonl"), said("둘째 대화"));
    const titles = () => conversations(dir).map((c) => c.title).sort();
    expect(setAside(dir, "a")).toBe(true);
    expect([titles(), fileOf(dir, "a")]).toEqual([["둘째 대화"], null]);
    expect([setAside(dir, "a"), setAside(dir, "../a"), putBack(dir, "b")]).toEqual([false, false, false]); // gone already; not a name; never deleted
    expect(putBack(dir, "a")).toBe(true);
    expect(titles()).toEqual(["둘째 대화", "첫 대화"]);
    setAside(dir, "b", 10);
    await Bun.sleep(100);
    expect([putBack(dir, "b"), existsSync(join(dir, "b.deleted"))]).toEqual([false, false]); // too late
    writeFileSync(join(dir, "c.deleted"), said("재시작 전에 지운 대화"));
    emptyTrash(dir);
    expect(existsSync(join(dir, "c.deleted"))).toBe(false);
    expect(titles()).toEqual(["첫 대화"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
