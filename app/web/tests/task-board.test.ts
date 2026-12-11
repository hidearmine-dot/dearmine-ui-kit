import { describe, expect, it } from "vitest";
import { columnAfterLesson, columnForProgress, dueTag, planTaskMove, type TaskPos } from "@/lib/task-board";

const board: TaskPos[] = [
  { id: "a", col: "todo", sort: 0 },
  { id: "b", col: "todo", sort: 1 },
  { id: "c", col: "todo", sort: 2 },
  { id: "d", col: "doing", sort: 0 },
  { id: "e", col: "done", sort: 0 },
];

/** Áp các dòng cần ghi rồi đọc lại thứ tự id của một cột. */
function apply(tasks: TaskPos[], updates: TaskPos[] | null, col: TaskPos["col"]): string[] {
  const byId = new Map(tasks.map((t) => [t.id, { ...t }]));
  for (const u of updates ?? []) byId.set(u.id, { ...u });
  return [...byId.values()]
    .filter((t) => t.col === col)
    .sort((x, y) => x.sort - y.sort)
    .map((t) => t.id);
}

describe("planTaskMove", () => {
  it("đổi chỗ trong cùng cột: chỉ ghi dòng đổi", () => {
    const updates = planTaskMove(board, "c", "todo", 0);
    expect(apply(board, updates, "todo")).toEqual(["c", "a", "b"]);
    expect(updates).toHaveLength(3);
  });
  it("thả lại đúng chỗ cũ: không ghi gì", () => {
    expect(planTaskMove(board, "b", "todo", 1)).toEqual([]);
  });
  it("kéo sang cột khác, chèn vào đầu", () => {
    const updates = planTaskMove(board, "a", "doing", 0);
    expect(apply(board, updates, "doing")).toEqual(["a", "d"]);
    expect(apply(board, updates, "todo")).toEqual(["b", "c"]);
  });
  it("kéo vào cột rỗng hoặc cuối cột", () => {
    const single: TaskPos[] = [{ id: "x", col: "todo", sort: 5 }];
    expect(planTaskMove(single, "x", "done", 0)).toEqual([{ id: "x", col: "done", sort: 0 }]);
    expect(apply(board, planTaskMove(board, "a", "done", 99), "done")).toEqual(["e", "a"]);
  });
  it("vị trí âm, số lẻ, NaN → kẹp về khoảng hợp lệ", () => {
    expect(apply(board, planTaskMove(board, "c", "todo", -3), "todo")).toEqual(["c", "a", "b"]);
    expect(apply(board, planTaskMove(board, "a", "todo", 1.9), "todo")).toEqual(["b", "a", "c"]);
    expect(apply(board, planTaskMove(board, "c", "todo", Number.NaN), "todo")).toEqual(["c", "a", "b"]);
  });
  it("cột đích có số thứ tự trùng / thủng lỗ → đánh lại 0..n", () => {
    const messy: TaskPos[] = [
      { id: "a", col: "todo", sort: 4 },
      { id: "b", col: "todo", sort: 4 },
      { id: "c", col: "doing", sort: 9 },
    ];
    const updates = planTaskMove(messy, "c", "todo", 1);
    expect(apply(messy, updates, "todo")).toEqual(["a", "c", "b"]);
    expect(updates?.map((u) => u.sort).sort()).toEqual([0, 1, 2]);
  });
  it("việc không có trong danh sách của tôi → null", () => {
    expect(planTaskMove(board, "zzz", "todo", 0)).toBeNull();
    expect(planTaskMove([], "a", "todo", 0)).toBeNull();
  });
});

describe("columnForProgress", () => {
  it("chưa học → Cần học; học dở → Đang học; đủ bài → Đã xong", () => {
    expect(columnForProgress(0, 5)).toBe("todo");
    expect(columnForProgress(1, 5)).toBe("doing");
    expect(columnForProgress(5, 5)).toBe("done");
    expect(columnForProgress(7, 5)).toBe("done");
  });
  it("khoá chưa có bài không bao giờ tính là xong", () => {
    expect(columnForProgress(0, 0)).toBe("todo");
  });
});

describe("columnAfterLesson", () => {
  it("xong bài đầu: Cần học → Đang học", () => {
    expect(columnAfterLesson("todo", false)).toBe("doing");
  });
  it("xong cả khoá: cột nào cũng sang Đã xong", () => {
    expect(columnAfterLesson("todo", true)).toBe("done");
    expect(columnAfterLesson("doing", true)).toBe("done");
    expect(columnAfterLesson("done", true)).toBe("done");
  });
  it("không kéo ngược việc tôi đã tự đưa sang cột sau", () => {
    expect(columnAfterLesson("done", false)).toBe("done");
    expect(columnAfterLesson("doing", false)).toBe("doing");
  });
});

describe("dueTag", () => {
  const today = "2026-11-23";
  it("không có hạn → không có nhãn", () => {
    expect(dueTag(null, "todo", today)).toBeNull();
  });
  it("hạn hôm nay và quá hạn → hồng", () => {
    expect(dueTag("2026-11-23", "todo", today)).toEqual({ text: "Hôm nay", tone: "rose" });
    expect(dueTag("2026-11-20", "doing", today)).toEqual({ text: "Quá hạn 20/11", tone: "rose" });
  });
  it("hạn sắp tới → ngày tháng; khác năm thì kèm năm", () => {
    expect(dueTag("2026-11-26", "todo", today)).toEqual({ text: "26/11", tone: "" });
    expect(dueTag("2027-01-05", "todo", today)).toEqual({ text: "05/01/2027", tone: "" });
  });
  it("cột Đã xong luôn xanh, kể cả khi đã quá hạn", () => {
    expect(dueTag("2026-11-01", "done", today)).toEqual({ text: "Đã xong", tone: "sage" });
    expect(dueTag(null, "done", today)).toEqual({ text: "Đã xong", tone: "sage" });
  });
});

describe("placeTask / indexInColumn", () => {
  const ids = (list: TaskPos[], col: TaskPos["col"]) => list.filter((t) => t.col === col).map((t) => t.id);
  it("đổi chỗ trong cột và sang cột khác", async () => {
    const { placeTask, indexInColumn } = await import("@/lib/task-board");
    const sameCol = placeTask(board, "a", "todo", 2);
    expect(ids(sameCol, "todo")).toEqual(["b", "c", "a"]);
    expect(indexInColumn(sameCol, "a")).toBe(2);
    const across = placeTask(board, "b", "doing", 0);
    expect(ids(across, "doing")).toEqual(["b", "d"]);
    expect(ids(across, "todo")).toEqual(["a", "c"]);
    expect(across.find((t) => t.id === "b")?.col).toBe("doing");
    expect(ids(placeTask(board, "b", "done", 9), "done")).toEqual(["e", "b"]);
  });
  it("không sửa danh sách gốc; id lạ → giữ nguyên", async () => {
    const { placeTask, indexInColumn } = await import("@/lib/task-board");
    const before = JSON.stringify(board);
    expect(placeTask(board, "zzz", "done", 0)).toEqual(board);
    placeTask(board, "a", "done", 0);
    expect(JSON.stringify(board)).toBe(before);
    expect(indexInColumn(board, "zzz")).toBe(-1);
  });
  it("kết quả ở trình duyệt khớp với thứ tự máy chủ sẽ ghi", async () => {
    const { placeTask, indexInColumn } = await import("@/lib/task-board");
    const next = placeTask(board, "c", "doing", 1);
    const updates = planTaskMove(board, "c", "doing", indexInColumn(next, "c"));
    expect(apply(board, updates, "doing")).toEqual(ids(next, "doing"));
  });
});
