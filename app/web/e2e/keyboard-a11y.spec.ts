import { expect, test, type Page } from "@playwright/test";
import { createUser, signIn, sql } from "./db";

// Đi hết một luồng học chỉ bằng bàn phím (Tab / Enter / mũi tên / Esc), thấy rõ viền focus,
// và mọi nút / link / ô nhập trên các màn chính đều có tên đọc được (aria-label hoặc chữ).

/** Nhấn Tab cho tới khi phần tử đang focus thoả `match` (tối đa `max` lần). */
async function tabTo(page: Page, match: string, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const text = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? `${el.getAttribute("aria-label") ?? ""} ${el.textContent ?? ""}`.replace(/\s+/g, " ").trim() : "";
    });
    if (text.includes(match)) return;
  }
  throw new Error(`Tab ${max} lần vẫn chưa tới phần tử có chữ "${match}"`);
}

/** Phần tử đang focus có viền / bóng nhìn thấy được không. */
const focusRingVisible = (page: Page) =>
  page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement as Element);
    return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
  });

test("đi hết một luồng học bằng bàn phím", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-keyboard", role: "learner" });
  await signIn(context, learner);
  const [course] = await sql<{ slug: string; title: string }[]>`
    select c.slug, c.title from courses c
    where c.status = 'published' and c.deleted_at is null
      and (select count(*) from lessons l where l.course_id = c.id) >= 3
      and (select l.type from lessons l where l.course_id = c.id order by l.sort limit 1) <> 'quiz'
    order by c.title limit 1`;

  // Thư viện khoá học → thẻ khoá → Enter
  await page.goto("/courses");
  await expect(page.getByRole("heading", { name: "Thư viện khoá học" })).toBeVisible();
  await tabTo(page, course.title);
  expect(await focusRingVisible(page), "thẻ khoá có viền focus").toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/courses/${course.slug}$`));

  // Bắt đầu học → Enter
  await tabTo(page, "Bắt đầu học");
  expect(await focusRingVisible(page), "nút Bắt đầu học có viền focus").toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/learn/${course.slug}/`));
  const first = page.url();

  // ← → chuyển bài (không đang gõ trong ô nào)
  await page.getByRole("button", { name: "Xong bài, học tiếp" }).waitFor();
  await page.locator("body").press("ArrowRight");
  await expect(page).not.toHaveURL(first);
  // Chờ bài 2 gắn xong (phím ← của bài 2 chỉ có sau khi phòng học mới vẽ xong) rồi mới bấm ←
  await expect(page.getByText(/Bài 2 ·/).first()).toBeVisible();
  await page.getByRole("button", { name: "Xong bài, học tiếp" }).waitFor();
  await page.locator("body").press("ArrowLeft");
  await expect(page).toHaveURL(first);

  // Chế độ tập trung bằng bàn phím, Esc để thoát
  await tabTo(page, "Tập trung");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveClass(/focus/);
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveClass(/focus/);

  // Xong bài bằng Enter → sang bài kế, tiến độ ghi vào cơ sở dữ liệu
  await tabTo(page, "Xong bài, học tiếp");
  expect(await focusRingVisible(page), "nút Xong bài có viền focus").toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).not.toHaveURL(first);
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from lesson_progress where user_id = ${learner.id}`;
  expect(n).toBe(1);
});

test("mọi nút, link, ô nhập ở các màn chính đều có tên đọc được", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-names", role: "learner" });
  const admin = await createUser({ label: "admin-names", role: "admin" });
  await signIn(context, learner);
  const [course] = await sql<{ slug: string; id: string }[]>`select slug, id from courses where status = 'published' order by title limit 1`;
  const [lesson] = await sql<{ id: string }[]>`select id from lessons where course_id = ${course.id} order by sort limit 1`;

  const paths = ["/", "/courses", `/courses/${course.slug}`, `/learn/${course.slug}/${lesson.id}`, "/library", "/board", "/rank", "/heal"];
  const adminPaths = ["/admin/courses", `/admin/courses/${course.id}`, "/admin/library", "/admin/progress", "/admin/users"];
  for (const path of [...paths, ...adminPaths]) {
    if (path === adminPaths[0]) {
      await context.clearCookies();
      await signIn(context, admin);
    }
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const unnamed = await page.evaluate(() => {
      const nameOf = (el: Element) => {
        const byId = (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
        const labels = "labels" in el ? Array.from((el as HTMLInputElement).labels ?? []).map((l) => l.textContent ?? "").join(" ") : "";
        const img = el.querySelector("img[alt]")?.getAttribute("alt") ?? "";
        return [el.getAttribute("aria-label"), byId, labels, el.textContent, el.getAttribute("title"), img, el.getAttribute("placeholder")].join("").trim();
      };
      const visible = (el: Element) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      };
      return Array.from(document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button]"))
        .filter(visible)
        .filter((el) => !nameOf(el))
        .map((el) => el.outerHTML.slice(0, 120));
    });
    expect(unnamed, `phần tử không có tên ở ${path}`).toEqual([]);
  }
});
