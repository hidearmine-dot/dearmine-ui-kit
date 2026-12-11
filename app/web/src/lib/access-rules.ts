// Quy tắc "ai được vào" và "ai là Admin" — hàm thuần, dùng trong lib/auth.ts, có test ở tests/access-rules.test.ts.

/** Tách biến môi trường dạng "a@x.com, b@y.com" thành danh sách chữ thường, bỏ phần tử rỗng. */
export function parseList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Miền của email (phần sau dấu @ cuối cùng); chuỗi rỗng nếu email sai dạng. */
export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) return "";
  return email.slice(at + 1).toLowerCase();
}

export function isAdminEmail(email: string, adminEmails: string[]): boolean {
  return adminEmails.includes(normalizeEmail(email));
}

/**
 * Được vào khi: miền email thuộc ALLOWED_EMAIL_DOMAINS (khớp nguyên miền, không tính miền con),
 * HOẶC có lời mời, HOẶC email nằm trong ADMIN_EMAILS (để Admin đầu tiên vào được khi chưa ai mời).
 */
export function isEmailAllowed(input: { email: string; allowedDomains: string[]; adminEmails: string[]; hasInvite: boolean }): boolean {
  const email = normalizeEmail(input.email);
  const domain = emailDomain(email);
  if (!domain) return false;
  if (input.hasInvite) return true;
  if (isAdminEmail(email, input.adminEmails)) return true;
  return input.allowedDomains.includes(domain);
}
