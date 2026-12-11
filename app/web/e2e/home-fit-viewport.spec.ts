import { expect, test, type Page } from "@playwright/test";
import { vnDay } from "../src/lib/dates";
import { createUser, signIn, sql } from "./db";

// Trang chủ máy tính vừa khít màn hình: bật đủ 4 tiện ích ở nhiều cỡ cửa sổ thật (laptop thấp → màn 2K, kể cả 1920 × 910 —
// Chrome toàn màn hình 1080p có thanh tab) vẫn không cuộn, không ô nào chui xuống thanh nhạc, KHÔNG CHỮ NÀO BỊ CẮT trong ô
// (đo từng phần tử con nằm trọn trong khung ô — nội dung căn giữa tràn lên trên thì scrollHeight không bắt được, lỗi 30/11/2026),
// cụm chữ đứng yên khi bật / gỡ tiện ích. Hai trường hợp: 3 việc tới hạn (ô "Việc hôm nay" cao nhất) và không có việc nào.
// Đặt E2E_SHOTS=<thư mục> để lưu ảnh chụp từng cỡ mà xem bằng mắt (bắt buộc trước khi đẩy thay đổi giao diện — .claude/rules/workflow.md).

/** Số đo bố cục: trang / #view có cuộn không, đáy nội dung so với đáy #view và đỉnh thanh nhạc, phần tử nào bị cắt. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const view = document.getElementById("view")!;
    const player = document.querySelector(".player")!.getBoundingClientRect();
    const widgets = Array.from(document.querySelectorAll<HTMLElement>(".home > .widget"));
    const hello = document.querySelector<HTMLElement>(".hello")!;
    const cut: string[] = [];
    for (const w of widgets) {
      const tile = (w.firstElementChild as HTMLElement).getBoundingClientRect();
      for (const el of Array.from(w.firstElementChild!.querySelectorAll<HTMLElement>("*"))) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.top < tile.top - 1 || r.bottom > tile.bottom + 1 || r.left < tile.left - 1 || r.right > tile.right + 1) {
          cut.push(`${w.dataset.widget}: <${el.tagName.toLowerCase()} class="${el.className}"> ${(el.textContent ?? "").trim().slice(0, 30)}`);
        }
      }
      const t = w.firstElementChild as HTMLElement;
      if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) cut.push(`${w.dataset.widget}: tràn khung`);
    }
    return {
      pageScroll: document.scrollingElement!.scrollHeight - window.innerHeight,
      viewScroll: view.scrollHeight - view.clientHeight,
      viewScrollX: view.scrollWidth - view.clientWidth,
      bottom: Math.max(hello.getBoundingClientRect().bottom, ...widgets.map((w) => w.getBoundingClientRect().bottom)),
      viewBottom: view.getBoundingClientRect().bottom,
      playerTop: player.top,
      cut,
      helloSpot: [hello.offsetLeft, hello.offsetTop],
    };
  });

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 650 },
  { width: 1440, height: 900 },
  { width: 1536, height: 730 },
  { width: 1536, height: 864 },
  { width: 1600, height: 900 },
  { width: 1920, height: 910 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1300 },
];

for (const tasks of [3, 0]) {
  for (const viewport of VIEWPORTS) {
    test(`trang chủ ${viewport.width}×${viewport.height}, ${tasks} việc: đủ 4 tiện ích vừa khít, không chữ nào bị cắt`, async ({ browser }) => {
      const user = await createUser({ label: "home-fit", role: "learner", name: "Long Bạch" });
      const today = vnDay(new Date());
      const titles = ["Xem lại slide quy trình chăm sóc khách hàng", "Làm bài kiểm tra chương 2", "Ghi chú buổi học sáng nay"];
      for (const [i, title] of titles.slice(0, tasks).entries()) {
        await sql`insert into tasks (user_id, title, col, sort, due_date) values (${user.id}, ${title}, 'todo', ${i}, ${today})`;
      }
      const ctx = await browser.newContext({ viewport });
      await signIn(ctx, user);
      const page = await ctx.newPage();
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto("/");
      await expect(page.locator(".home:not([data-wait])")).toBeVisible();
      const alone = await layout(page);

      await page.getByRole("button", { name: "Thêm tiện ích" }).click();
      const pop = page.getByRole("dialog", { name: "Tiện ích trang chủ" });
      for (const label of ["Đồng hồ tập trung", "Học tiếp", "Việc hôm nay", "Lời nhắn hôm nay"]) {
        await pop.getByRole("button", { name: new RegExp(`^${label}`) }).click();
      }
      await page.keyboard.press("Escape");
      await expect(page.locator(".home > .widget")).toHaveCount(4);
      if (tasks) await expect(page.getByText(titles[tasks - 1])).toBeVisible();
      await expect(page.locator(".home .sk-tile")).toHaveCount(0);
      // Chờ hiệu ứng hiện dần (.rise, dịch lên 14px) chạy xong rồi mới đo
      await page.waitForFunction(() =>
        document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState !== "running"),
      );
      await page.mouse.move(0, 0);
      const shots = process.env.E2E_SHOTS;
      if (shots) await page.screenshot({ path: `${shots}/home-${viewport.width}x${viewport.height}-${tasks}viec.png` });

      const all = await layout(page);
      expect(all.cut).toEqual([]);
      expect(all.pageScroll).toBeLessThanOrEqual(0);
      expect(all.viewScroll).toBeLessThanOrEqual(0);
      expect(all.viewScrollX).toBeLessThanOrEqual(0);
      expect(all.bottom).toBeLessThanOrEqual(all.viewBottom + 0.5);
      expect(all.bottom).toBeLessThan(all.playerTop);
      expect(all.helloSpot).toEqual(alone.helloSpot);
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
}
