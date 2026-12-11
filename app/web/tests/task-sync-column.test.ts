import { describe, expect, it } from "vitest";
import { columnAfterSync, type TaskColumn } from "@/lib/task-board";

// Cột của việc được giao sau khi Admin đổi cấu trúc khoá (thêm / xoá bài, chương, câu hỏi; đăng lại khoá).
describe("columnAfterSync", () => {
  it("xong đủ mọi bài còn lại → Đã xong, dù đang ở cột nào", () => {
    for (const col of ["todo", "doing", "done"] as TaskColumn[]) expect(columnAfterSync(col, 3, 3)).toBe("done");
    // Admin xoá bớt bài: số bài đã xong có thể lớn hơn tổng mới.
    expect(columnAfterSync("doing", 4, 3)).toBe("done");
  });

  it("đang Đã xong mà khoá có thêm bài → về Đang học; chưa xong bài nào thì về Cần học", () => {
    expect(columnAfterSync("done", 3, 4)).toBe("doing");
    expect(columnAfterSync("done", 0, 4)).toBe("todo");
  });

  it("Cần học mà đã có bài xong → Đang học", () => {
    expect(columnAfterSync("todo", 1, 4)).toBe("doing");
    expect(columnAfterSync("todo", 0, 4)).toBe("todo");
  });

  it("không kéo ngược việc tôi đã tự đưa sang Đang học", () => {
    expect(columnAfterSync("doing", 0, 4)).toBe("doing");
    expect(columnAfterSync("doing", 2, 4)).toBe("doing");
  });

  it("khoá không còn bài nào học được → không coi là xong", () => {
    expect(columnAfterSync("done", 0, 0)).toBe("todo");
    expect(columnAfterSync("done", 2, 0)).toBe("doing");
    expect(columnAfterSync("todo", 0, 0)).toBe("todo");
  });
});
