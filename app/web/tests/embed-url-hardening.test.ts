import { describe, expect, it } from "vitest";
import { toEmbed } from "@/lib/embed-url";
import { checkLessonSource, embedForLesson } from "@/lib/lesson-source";
import { checkResourceSource } from "@/lib/resource-source";

// Các ca sau rà soát: tên thuộc tính có sẵn của Object, link có /u/<số>/, resourcekey của Drive, mốc giờ YouTube.
const YT = "https://www.youtube-nocookie.com/embed/";
const DOC = "195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE";
const FILE = "1a2B3c4D5e6F7g8H9i0J_kLmN";

describe("toEmbed — tên thuộc tính có sẵn của Object không phải loại tài liệu", () => {
  it.each(["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf"])("docs.google.com/%s/d/… → null", (name) => {
    expect(toEmbed(`https://docs.google.com/${name}/d/${DOC}/edit`)).toBeNull();
  });

  it("form bài học và kho học liệu báo link sai thay vì lỗi máy chủ", () => {
    expect(checkLessonSource(`https://docs.google.com/constructor/d/${DOC}/edit`, null)).toMatchObject({ ok: false, reason: "invalid-link" });
    expect(checkResourceSource(`https://docs.google.com/__proto__/d/${DOC}/edit`, null)).toMatchObject({ ok: false, reason: "invalid-link" });
  });
});

describe("toEmbed — link có /u/<số>/ (đăng nhập nhiều tài khoản Google)", () => {
  it.each([
    [`https://docs.google.com/document/u/0/d/${DOC}/edit`, "doc"],
    [`https://docs.google.com/u/1/document/d/${DOC}/edit`, "doc"],
    [`https://docs.google.com/presentation/u/2/d/${DOC}/edit`, "slides"],
    [`https://docs.google.com/spreadsheets/u/0/d/${DOC}/edit#gid=0`, "sheet"],
  ])("%s", (raw, kind) => {
    const e = toEmbed(raw);
    expect(e?.kind).toBe(kind);
    expect(e?.embedUrl).not.toContain("/u/");
  });

  it("Drive /file/u/0/d/ và /u/0/open?id=", () => {
    const want = { kind: "file", embedUrl: `https://drive.google.com/file/d/${FILE}/preview`, openUrl: `https://drive.google.com/file/d/${FILE}/view` };
    expect(toEmbed(`https://drive.google.com/file/u/0/d/${FILE}/view`)).toEqual(want);
    expect(toEmbed(`https://drive.google.com/u/1/open?id=${FILE}`)).toEqual(want);
  });

  it("u không kèm số, hoặc số không kèm u → vẫn từ chối", () => {
    expect(toEmbed(`https://docs.google.com/document/u/x/d/${DOC}/edit`)).toBeNull();
    expect(toEmbed(`https://docs.google.com/document/0/d/${DOC}/edit`)).toBeNull();
  });
});

describe("toEmbed — resourcekey của Drive", () => {
  it("giữ resourcekey ở cả link nhúng và link mở tab mới", () => {
    expect(toEmbed(`https://drive.google.com/file/d/${FILE}/view?usp=sharing&resourcekey=0-AbC_d-123`)).toEqual({
      kind: "file",
      embedUrl: `https://drive.google.com/file/d/${FILE}/preview?resourcekey=0-AbC_d-123`,
      openUrl: `https://drive.google.com/file/d/${FILE}/view?resourcekey=0-AbC_d-123`,
    });
  });

  it("resourcekey lạ (có ký tự đặc biệt) → bỏ qua, link vẫn dùng được", () => {
    expect(toEmbed(`https://drive.google.com/file/d/${FILE}/view?resourcekey=%22%3E%3Cscript%3E`)?.embedUrl).toBe(`https://drive.google.com/file/d/${FILE}/preview`);
  });
});

describe("embedForLesson — khung hiển thị bài học", () => {
  const drive = `https://drive.google.com/file/d/${FILE}/view`;

  it("tái hiện: link file Drive tự nó là `file` (khung nền kem)", () => {
    expect(toEmbed(drive)?.kind).toBe("file");
  });

  it("bài video dùng file Drive → khung video tối", () => {
    expect(embedForLesson(drive, "video")).toMatchObject({ kind: "video", embedUrl: `https://drive.google.com/file/d/${FILE}/preview` });
  });

  it("bài slide / tài liệu dùng file Drive → giữ khung giấy", () => {
    expect(embedForLesson(drive, "slides")?.kind).toBe("file");
    expect(embedForLesson(drive, "doc")?.kind).toBe("file");
  });

  it("bài tập, chưa có link, link sai → null", () => {
    expect(embedForLesson(drive, "quiz")).toBeNull();
    expect(embedForLesson(null, "video")).toBeNull();
    expect(embedForLesson("https://vimeo.com/123456", "video")).toBeNull();
  });
});

describe("toEmbed — mốc giờ YouTube (t / start)", () => {
  it.each([
    ["https://youtu.be/aqz-KE-bpKQ?t=90", 90],
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=30s", 30],
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=1h2m3s", 3723],
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=2m", 120],
    ["https://www.youtube.com/embed/aqz-KE-bpKQ?start=45", 45],
  ])("%s → bắt đầu ở giây %i", (raw, start) => {
    expect(toEmbed(raw)).toEqual({
      kind: "video",
      embedUrl: `${YT}aqz-KE-bpKQ?rel=0&start=${start}`,
      openUrl: `https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=${start}s`,
    });
  });

  it("video trong danh sách phát vẫn giữ mốc giờ", () => {
    expect(toEmbed("https://www.youtube.com/watch?v=aqz-KE-bpKQ&list=PL1234567&t=10")).toEqual({
      kind: "video",
      embedUrl: `${YT}aqz-KE-bpKQ?list=PL1234567&start=10`,
      openUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ&list=PL1234567&t=10s",
    });
  });

  it.each(["t=abc", "t=0", "t=-5", "t=1x", "start=%22onload", "t=99999999999"])("mốc giờ sai (%s) → bỏ qua", (q) => {
    expect(toEmbed(`https://www.youtube.com/watch?v=aqz-KE-bpKQ&${q}`)?.embedUrl).toBe(`${YT}aqz-KE-bpKQ?rel=0`);
  });
});
