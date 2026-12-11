"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/auth";

async function startGoogleSignIn(pickAccount: boolean) {
  try {
    // Ném lỗi chuyển hướng sang Google khi thành công — phải để lỗi đó đi tiếp.
    await signIn("google", { redirectTo: "/" }, pickAccount ? { prompt: "select_account" } : undefined);
  } catch (error) {
    if (error instanceof AuthError) {
      console.error("[auth] không bắt đầu được đăng nhập Google:", error.type);
      redirect("/login?error=failed");
    }
    throw error;
  }
}

export async function signInWithGoogle() {
  await startGoogleSignIn(false);
}

/** Sau khi bị từ chối: buộc Google hỏi lại chọn tài khoản, nếu không sẽ tự vào lại đúng tài khoản vừa bị từ chối. */
export async function signInWithAnotherGoogleAccount() {
  await startGoogleSignIn(true);
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
