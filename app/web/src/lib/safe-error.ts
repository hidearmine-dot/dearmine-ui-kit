// Ghi log lỗi mà không lộ dữ liệu riêng tư. Lỗi của trình điều khiển cơ sở dữ liệu thường kèm câu SQL
// và tham số — tức là nội dung ghi chú dán hay dữ liệu tịnh tâm. docs/system-architecture.md mục "Bảo mật":
// không ghi những thứ đó vào log, nên chỉ giữ tên lỗi và mã lỗi PostgreSQL.

export function safeErrorInfo(error: unknown): { name: string; code?: string } {
  if (!(error instanceof Error)) return { name: typeof error };
  const code = (error as { code?: unknown }).code ?? (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? { name: error.name, code } : { name: error.name };
}

/**
 * Logger cho Auth.js (tùy chọn `logger` của NextAuth). Logger mặc định in lỗi gốc mà Auth.js bọc trong `cause.err`
 * (với lỗi adapter là câu SQL kèm tham số: mã phiên, email) và cả phần chi tiết JSON. Ở đây chỉ in loại lỗi của Auth.js
 * (`error.type`, vd AdapterError, OAuthCallbackError) và tên / mã của lỗi gốc. `debug` không đặt → Auth.js tắt khi không bật debug.
 */
export const safeAuthLogger = {
  error(error: Error) {
    const type = (error as { type?: unknown }).type;
    const cause = (error.cause as { err?: unknown } | undefined)?.err;
    console.error(`[auth][error] ${typeof type === "string" ? type : error.name}`, safeErrorInfo(cause ?? error));
  },
  warn(code: string) {
    console.warn(`[auth][warn] ${code}`);
  },
};
