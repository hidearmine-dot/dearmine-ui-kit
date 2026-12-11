#!/usr/bin/env bash
# Sao lưu cơ sở dữ liệu ra thư mục backups/ cạnh script này, rồi xoá bản cũ hơn 14 ngày.
#   ./backup.sh                                              chạy tay
#   0 2 * * * cd /opt/academy/deploy && ./backup.sh          cron hằng ngày 02:00
# VPS dùng chung Caddy: script được nối thành /opt/academy-app/backup.sh (cạnh compose.yml), cron ở /etc/cron.d.
# Phục hồi: xem docs/deployment-guide.md, mục "Sao lưu và phục hồi".
set -euo pipefail

cd "$(dirname "$0")"
umask 077 # file sao lưu chứa dữ liệu riêng tư: chỉ chủ tài khoản đọc được

KEEP_DAYS=14
mkdir -p backups

# Tên có cả giờ-phút-giây: chạy nhiều lần trong ngày (cron + trước mỗi lần cập nhật) không ghi đè lên nhau.
out="backups/academy-$(date +%F-%H%M%S).dump"
tmp="$out.partial"
trap 'rm -f "$tmp"' EXIT

# Tên người dùng và tên cơ sở dữ liệu đọc ngay trong container db — không cần nạp .env vào shell.
# pg_dump lỗi → dừng tại đây, file dở bị xoá (trap), các bản cũ còn nguyên.
if ! docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$tmp"; then
  echo "Sao lưu thất bại: pg_dump báo lỗi (dịch vụ db có đang chạy không? xem: docker compose ps)." >&2
  exit 1
fi

if [ ! -s "$tmp" ]; then
  echo "Sao lưu thất bại: file rỗng." >&2
  exit 1
fi
mv "$tmp" "$out"

# Chỉ dọn bản cũ SAU KHI bản mới đã ghi xong.
find backups -maxdepth 1 -type f -name 'academy-*.dump' -mtime +"$KEEP_DAYS" -delete

echo "Đã sao lưu: $out ($(du -h "$out" | cut -f1))"
