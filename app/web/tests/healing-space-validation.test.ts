import { describe, expect, it } from "vitest";
import { addBreathRoundsInput, saveHealingLogInput } from "@/lib/validation/healing";
import { saveStickyNotesInput, saveUserSettingsInput } from "@/lib/validation/space";

const OWNER = "105c6ace-8742-49bf-9264-d79e15d79f74";
const GUARD = { ownerId: OWNER, baseAt: 0 };

describe("chủ dữ liệu + bản gốc bắt buộc", () => {
  it("thiếu hoặc sai dạng ownerId / baseAt → từ chối", () => {
    const notes = { notes: [] };
    expect(saveStickyNotesInput.safeParse(notes).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...notes, ownerId: OWNER }).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...notes, ownerId: "abc", baseAt: 0 }).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...notes, ownerId: OWNER, baseAt: -1 }).success).toBe(false);
    expect(addBreathRoundsInput.safeParse({ rounds: 1 }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ day: "2026-11-23", mood: 1, gratitude: ["", "", ""] }).success).toBe(false);
  });
});

describe("saveHealingLogInput", () => {
  const ok = { ownerId: OWNER, day: "2026-11-23", mood: 3, gratitude: ["Cà phê", "", "Xong bài"] };
  it("nhận cảm xúc 0–4 hoặc rỗng, đúng 3 ô biết ơn", () => {
    expect(saveHealingLogInput.safeParse(ok).success).toBe(true);
    expect(saveHealingLogInput.safeParse({ ...ok, mood: null }).success).toBe(true);
  });
  it("từ chối cảm xúc ngoài 0–4, số lẻ, sai số ô, ô quá dài, ngày sai dạng", () => {
    expect(saveHealingLogInput.safeParse({ ...ok, mood: 5 }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ ...ok, mood: 1.5 }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ ...ok, gratitude: ["a", "b"] }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ ...ok, gratitude: ["a", "b", "c", "d"] }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ ...ok, gratitude: ["x".repeat(201), "", ""] }).success).toBe(false);
    expect(saveHealingLogInput.safeParse({ ...ok, day: "23/11/2026" }).success).toBe(false);
  });
  it("không nhận user id từ trình duyệt (trường lạ bị bỏ)", () => {
    const r = saveHealingLogInput.safeParse({ ...ok, userId: "someone-else" });
    expect(r.success && "userId" in r.data).toBe(false);
  });
});

describe("addBreathRoundsInput", () => {
  it("chỉ nhận số nguyên 1–10", () => {
    expect(addBreathRoundsInput.safeParse({ ownerId: OWNER, rounds: 1 }).success).toBe(true);
    expect(addBreathRoundsInput.safeParse({ ownerId: OWNER, rounds: 0 }).success).toBe(false);
    expect(addBreathRoundsInput.safeParse({ ownerId: OWNER, rounds: 11 }).success).toBe(false);
    expect(addBreathRoundsInput.safeParse({ ownerId: OWNER, rounds: -3 }).success).toBe(false);
  });
});

describe("saveUserSettingsInput", () => {
  const ok = { ...GUARD, sceneId: "forest", musicMood: "jazz", volume: 0.4, youtubeLinks: ["https://youtu.be/jfKfPfyJRdk"] };
  it("nhận cảnh, tâm trạng có thật và link YouTube", () => {
    expect(saveUserSettingsInput.safeParse(ok).success).toBe(true);
  });
  it("từ chối cảnh lạ, tâm trạng lạ, âm lượng ngoài 0–1, link không phải YouTube, quá 8 link", () => {
    expect(saveUserSettingsInput.safeParse({ ...ok, sceneId: "nope" }).success).toBe(false);
    expect(saveUserSettingsInput.safeParse({ ...ok, musicMood: "rock" }).success).toBe(false);
    expect(saveUserSettingsInput.safeParse({ ...ok, volume: 2 }).success).toBe(false);
    expect(saveUserSettingsInput.safeParse({ ...ok, youtubeLinks: ["javascript:alert(1)"] }).success).toBe(false);
    expect(saveUserSettingsInput.safeParse({ ...ok, youtubeLinks: Array(9).fill(ok.youtubeLinks[0]) }).success).toBe(false);
  });
});

describe("saveStickyNotesInput", () => {
  const note = { text: "Việc cần làm", x: 150, y: 130, w: 280, h: 250, color: "", open: true };
  it("nhận tối đa 30 tờ, màu trong bảng 5 màu", () => {
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: [note, { ...note, color: "#f3b56c" }] }).success).toBe(true);
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: Array(30).fill(note) }).success).toBe(true);
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: [] }).success).toBe(true);
  });
  it("từ chối quá 30 tờ, màu lạ, toạ độ lẻ, chữ quá 20 000 ký tự", () => {
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: Array(31).fill(note) }).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: [{ ...note, color: "red" }] }).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: [{ ...note, x: 1.5 }] }).success).toBe(false);
    expect(saveStickyNotesInput.safeParse({ ...GUARD, notes: [{ ...note, text: "x".repeat(20_001) }] }).success).toBe(false);
  });
});
