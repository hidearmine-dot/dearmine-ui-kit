import type { Metadata } from "next";
import { LoginScene } from "@/components/shell/login-scene";
import { signInWithAnotherGoogleAccount, signInWithGoogle } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Đăng nhập — DEARMINE Academy" };

const wide = { justifyContent: "center", width: "100%" } as const;
const googleMark = <b style={{ color: "var(--amber)" }}>G</b>;

/** Lỗi khác "chưa được mời": vẫn hiện nút đăng nhập, kèm một dòng giải thích. */
function errorLine(error: string | undefined): string | null {
  if (!error) return null;
  if (error === "blocked") return "Tài khoản của bạn đang bị khoá. Nhờ Admin mở lại giúp nhé.";
  return "Chưa đăng nhập được. Bạn thử lại nhé.";
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const raw = (await searchParams).error;
  const error = Array.isArray(raw) ? raw[0] : raw;
  const notInvited = error === "not-invited";
  const message = notInvited ? null : errorLine(error);

  return (
    <>
      <LoginScene />
      <main id="view" style={{ inset: 20 }}>
        <section className="glass loginv rise">
          <span className="brand-mark" style={{ width: 46, height: 46, fontSize: 30 }}>
            d
          </span>
          {notInvited ? (
            <>
              <h2>
                Tài khoản này <em>chưa được mời</em>
              </h2>
              <p className="mute">Academy chỉ mở cho thành viên DEARMINE. Nhờ Admin mời email của bạn, hoặc đăng xuất rồi vào bằng email công ty.</p>
              <form action={signInWithAnotherGoogleAccount}>
                <button className="btn line" style={wide}>
                  {googleMark} Đăng xuất, dùng tài khoản khác
                </button>
              </form>
            </>
          ) : (
            <>
              <h2>
                Về lại <em>không gian</em> của bạn
              </h2>
              <p className="mute">Học, làm việc và nghỉ ngơi cùng DEARMINE.</p>
              {message && (
                <p role="alert" style={{ color: "var(--rose)", fontSize: 13.5 }}>
                  {message}
                </p>
              )}
              <form action={signInWithGoogle}>
                <button className="btn line" style={wide}>
                  {googleMark} Tiếp tục với Google
                </button>
              </form>
            </>
          )}
          <small>Chỉ dành cho thành viên DEARMINE.</small>
        </section>
      </main>
    </>
  );
}
