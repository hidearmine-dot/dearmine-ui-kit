import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";
import { isEmailAllowed, normalizeEmail, parseList } from "./access-rules";
import { applyAccessList, findInvite, touchLastSeen } from "./auth-events";
import { safeAuthLogger } from "./safe-error";

export type UserRole = "admin" | "learner";
export type UserStatus = "active" | "blocked";

declare module "next-auth" {
  // Cột riêng của bảng users — adapter trả cả dòng nên callback `session` đọc được.
  interface User {
    role?: UserRole;
    status?: UserStatus;
    departmentId?: string | null;
    lastSeenAt?: Date | string | null;
  }
  interface Session {
    user: { id: string; role: UserRole; status: UserStatus; departmentId: string | null; lastSeenAt: string | null } & DefaultSession["user"];
  }
}

const allowedDomains = () => parseList(process.env.ALLOWED_EMAIL_DOMAINS);
const adminEmails = () => parseList(process.env.ADMIN_EMAILS);

const SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens }),
  // 14 ngày (tự gia hạn mỗi ngày khi còn dùng): người mất quyền mà phiên chưa bị xoá cũng không ở lại quá lâu.
  session: { strategy: "database", maxAge: SESSION_MAX_AGE_SECONDS },
  // Log lỗi đăng nhập không in tham số câu SQL (mã phiên, email) — lib/safe-error.ts.
  logger: safeAuthLogger,
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Google({
      // Email luôn lưu chữ thường để so khớp với invites / ADMIN_EMAILS.
      profile(profile) {
        return { id: profile.sub, name: profile.name ?? "", email: normalizeEmail(profile.email), image: profile.picture ?? null };
      },
    }),
  ],
  callbacks: {
    /** Chạy TRƯỚC khi tạo người dùng: bị từ chối thì không có dòng `users` nào sinh ra. */
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google" || !profile?.email || profile.email_verified !== true) return "/login?error=not-invited";
      const email = normalizeEmail(profile.email);

      if (user.status === "blocked") return "/login?error=blocked";
      const [existing] = await db.select({ status: users.status }).from(users).where(eq(users.email, email)).limit(1);
      if (existing?.status === "blocked") return "/login?error=blocked";

      const invite = await findInvite(email);
      const allowed = isEmailAllowed({ email, allowedDomains: allowedDomains(), adminEmails: adminEmails(), hasInvite: invite !== null });
      return allowed ? true : "/login?error=not-invited";
    },
    /** Phiên lưu trong bảng `sessions`; mỗi lần đọc phiên, adapter trả dòng `users` mới nhất. */
    session({ session, user }) {
      return {
        expires: session.expires,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role ?? "learner",
          status: user.status ?? "blocked",
          departmentId: user.departmentId ?? null,
          lastSeenAt: user.lastSeenAt ? new Date(user.lastSeenAt).toISOString() : null,
        },
      };
    },
  },
  events: {
    /**
     * Áp quyền theo danh sách (vai Admin theo ADMIN_EMAILS, phòng ban từ lời mời, việc của các khoá đã giao — lib/auth-events.ts)
     * ở lần đầu VÀ mỗi lần đăng nhập: Auth.js nuốt lỗi của sự kiện, lần đầu hỏng thì lần sau bù. Chỉ ghi phần còn thiếu.
     */
    createUser: ({ user }) => applyAccessList(user),
    signIn: ({ user }) => applyAccessList(user),
  },
});

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  departmentId: string | null;
};

/**
 * Người dùng của phiên hiện tại; null nếu chưa đăng nhập hoặc đã bị khoá. Gộp lời gọi trong cùng một lần render.
 * Tiện thể ghi "lần cuối vào" (tối đa một lần mỗi 10 phút).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || u.status !== "active") return null;
  await touchLastSeen(u.id, u.lastSeenAt ? new Date(u.lastSeenAt) : null);
  return { id: u.id, name: u.name ?? "", email: u.email ?? "", image: u.image ?? null, role: u.role, departmentId: u.departmentId };
});

/** Dùng ở đầu mọi trang, query, action cần đăng nhập. Không có phiên hoặc bị khoá → về /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Như requireUser(); vai khác Admin → trang 404 (không lộ là có trang quản trị). */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}
