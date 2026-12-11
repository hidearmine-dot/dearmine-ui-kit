import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts` (chạy trên Node.js nên đọc được phiên trong cơ sở dữ liệu).
// Chưa có phiên (hoặc tài khoản bị khoá) → /login; đã có phiên mà vào /login → /.
// Đây chỉ là lớp chặn ngoài: mọi trang, query, action vẫn tự gọi requireUser() / requireAdmin().
export default auth((req) => {
  const status = req.auth?.user?.status;
  const isLogin = req.nextUrl.pathname === "/login";

  if (status === "active") {
    return isLogin ? NextResponse.redirect(new URL("/", req.nextUrl)) : NextResponse.next();
  }
  if (isLogin) return NextResponse.next();

  const login = new URL("/login", req.nextUrl);
  if (status === "blocked") login.searchParams.set("error", "blocked");
  return NextResponse.redirect(login);
});

export const config = {
  // Bỏ qua: đường của Auth.js, file tĩnh của Next, nhạc + ảnh nền (màn đăng nhập cũng cần ảnh cảnh), favicon.
  matcher: ["/((?!api/auth|_next/static|_next/image|media/|favicon.ico).*)"],
};
