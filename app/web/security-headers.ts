// Header bảo mật gắn vào MỌI phản hồi — next.config.ts gọi hàm này (xem docs/system-architecture.md mục "Bảo mật").
// Đặt ngoài src/ vì next.config.ts nạp trực tiếp, không qua bí danh "@/".

/** Chỉ ba nơi này được hiện trong khung nhúng (bài học, "Nhạc của tôi"). Thêm nguồn nhúng mới thì sửa cả lib/embed-url.ts. */
export const FRAME_SOURCES = ["https://www.youtube-nocookie.com", "https://docs.google.com", "https://drive.google.com"];

/**
 * Chính sách nội dung (CSP).
 *
 * Vì sao script-src / style-src có 'unsafe-inline':
 * - Next.js chèn script nội tuyến vào mọi trang (dữ liệu RSC để hydrate). Cách chặt hơn là nonce cho từng yêu cầu,
 *   nhưng nonce phải sinh trong proxy.ts và buộc mọi trang render động — trang tĩnh (404, lỗi) sẽ vỡ.
 *   Header đặt ở next.config là cách tài liệu Next 16 hướng dẫn khi không dùng nonce.
 * - Giao diện dùng thuộc tính style nội tuyến ở nhiều chỗ (màu bìa khoá, vị trí bảng nổi).
 * Bù lại: không nguồn script ngoài nào được phép, object-src 'none', base-uri 'self', frame-ancestors 'none'.
 *
 * 'unsafe-eval' chỉ bật lúc dev: React dùng eval để dựng lại stack lỗi; bản chạy thật không cần.
 */
export function contentSecurityPolicy(isDev: boolean): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    // data: cho lớp hạt nhiễu trong shell.css; googleusercontent cho ảnh đại diện Google.
    "img-src": ["'self'", "data:", "https://*.googleusercontent.com"],
    // Nhạc và âm thanh nền phát từ /media (cùng nguồn).
    "media-src": ["'self'"],
    // next/font tự lưu font về cùng nguồn.
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "frame-src": FRAME_SOURCES,
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // Nút "Tiếp tục với Google" là một form; khi JS chưa kịp chạy, trình duyệt gửi form rồi theo chuyển hướng sang Google.
    "form-action": ["'self'", "https://accounts.google.com"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export function securityHeaders(isDev: boolean): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(isDev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Cùng ý với frame-ancestors 'none', cho trình duyệt cũ chưa hiểu CSP cấp 2.
    { key: "X-Frame-Options", value: "DENY" },
  ];
}
