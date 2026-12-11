# Triển khai lên VPS

Có hai bản, cùng một ảnh Docker (`web/Dockerfile`):

| Bản | Dùng khi | File |
|---|---|---|
| **Caddy chung** — **bản đang chạy thật** ở `https://academy.example.com` | VPS đã có một Caddy giữ cổng 80/443 cho các app khác (VPS của DEARMINE) | `deploy/shared-caddy/` — xem mục "VPS dùng chung Caddy" |
| Tự có Caddy | VPS trống, chỉ chạy Academy | `deploy/docker-compose.yml` + `deploy/Caddyfile` — các mục còn lại của file này |

## Cần có trước

- VPS Linux (Ubuntu LTS), tối thiểu 2 vCPU, 2 GB RAM, 20 GB đĩa. Đã cài Docker + Docker Compose.
- Một tên miền (ví dụ `academy.example.com`) trỏ bản ghi A về IP của VPS. **Bắt buộc**: Google chỉ cho đăng nhập qua HTTPS trên tên miền thật.
- Mở cổng 80 và 443. Không mở cổng 5432 ra ngoài.

## Tạo khoá đăng nhập Google (làm một lần, do người có quyền Google Cloud của công ty)

1. Google Cloud Console → tạo dự án → "OAuth consent screen": loại **Internal** nếu công ty dùng Google Workspace (chỉ người trong tổ chức đăng nhập được), nếu không thì External.
2. "Credentials" → "OAuth client ID" → loại Web application.
3. Authorized redirect URI: `https://<tên-miền>/api/auth/callback/google` và `http://localhost:3000/api/auth/callback/google` (cho máy lập trình).
4. Lấy Client ID và Client Secret điền vào `.env`.

## Các file trong `deploy/`

**`docker-compose.yml`** — ba dịch vụ:

| Dịch vụ | Nội dung |
|---|---|
| `db` | `postgres:16`; volume `pgdata`; biến `POSTGRES_USER/PASSWORD/DB` lấy từ `.env`; có `healthcheck`; không công bố cổng |
| `web` | build từ `../web/Dockerfile`; `env_file: .env`; `DATABASE_URL` do compose tự ghép từ ba biến `POSTGRES_*`; `depends_on: db (healthy)`; gắn `./media:/app/public/media:ro`; không công bố cổng; lệnh khởi động (nằm trong Dockerfile): chạy migration rồi `node server.js` |
| `caddy` | `caddy:2`; cổng 80, 443; gắn `./Caddyfile`; volume `caddy_data` (giữ chứng chỉ) |

Tất cả `restart: unless-stopped`. Tên project là `academy-standalone` (cố ý khác `academy` của bản Caddy chung, để chạy nhầm file không đụng dữ liệu thật). Ngoài ra có dịch vụ `seed` (profile `seed`) **không tự chạy** — chỉ dùng để nạp dữ liệu mẫu bằng tay, xem "Lần đầu".

**Migration lúc khởi động:** `web/scripts/migrate.mjs` dùng `drizzle-orm/postgres-js/migrator` (ảnh chạy thật không có `drizzle-kit`). Nó đọc cùng thư mục `web/drizzle/` và ghi cùng bảng lịch sử với `npm run db:migrate` trên máy lập trình. Mọi migration chạy trong một giao dịch: lỗi giữa chừng thì không có gì được ghi.

**`Caddyfile`**

```
{$DOMAIN} {
	encode zstd gzip
	reverse_proxy web:3000
}
```

**`.env`** (không commit; mẫu ở `deploy/.env.example`): `DOMAIN`, `AUTH_URL=https://<tên-miền>`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAIL_DOMAINS`, `ADMIN_EMAILS`. **Không khai `DATABASE_URL`** — compose tự ghép từ ba biến `POSTGRES_*`. Mật khẩu cơ sở dữ liệu chỉ gồm chữ và số (`openssl rand -hex 24`); ký tự như `@ : / # $` làm hỏng địa chỉ kết nối.

**`backup.sh`**: chạy `pg_dump -Fc` trong container `db`, ghi ra `backups/academy-<ngày>-<giờphútgiây>.dump` (có giờ để chạy nhiều lần trong ngày không ghi đè nhau), rồi xoá bản cũ hơn 14 ngày. Sao lưu lỗi hoặc rỗng thì báo lỗi và không xoá bản cũ.

## File nhạc và ảnh (140 MB, không nằm trong git)

Chép một lần từ máy đang có mockup lên VPS, **trước** lần `docker compose up` đầu tiên. Trước khi chép, sinh bản ảnh cảnh nền rộng 1200px (`<id>-1200.jpg`, cho điện thoại — app chọn bằng `srcset`) ngay trên máy đó; script dùng `sharp` có sẵn sau `npm install` trong `web/`, chạy lại chỉ làm ảnh mới hoặc ảnh vừa thay:

```bash
cd web && node scripts/make-scene-sizes.mjs ../mockup/images/scenes && cd ..
# máy lập trình: ảnh trong web/public/media thì chạy `node scripts/make-scene-sizes.mjs` (thư mục mặc định)
rsync -av mockup/audio/  <vps>:/opt/academy/deploy/media/audio/
rsync -av mockup/images/ <vps>:/opt/academy/deploy/media/images/
```

Thư mục `deploy/media/` được gắn vào container ở `/app/public/media` (chỉ đọc). Đổi nhạc / ảnh sau này: chép file rồi chạy `docker compose restart web` — không cần build lại, nhưng **phải khởi động lại `web`**, vì máy chủ chỉ dò danh sách file tĩnh một lần lúc khởi động (file thêm sau đó báo 404).

## Lần đầu

```bash
git clone <kho mã> /opt/academy && cd /opt/academy/deploy
cp .env.example .env        # điền đủ giá trị
# chép media như trên
docker compose up -d --build
docker compose --profile seed run --rm seed     # tuỳ chọn: dữ liệu mẫu
```

Sau đó đăng nhập bằng một email có trong `ADMIN_EMAILS`.

## Thử trên máy cá nhân (có Docker)

Trong `deploy/.env` đặt `DOMAIN=http://localhost` và `AUTH_URL=http://localhost`, rồi chạy `docker compose -f deploy/docker-compose.yml up --build` và mở `http://localhost`. Muốn đăng nhập Google được ở chế độ này thì thêm `http://localhost/api/auth/callback/google` vào Authorized redirect URI. **Không** đặt `DOMAIN=localhost` (thiếu `http://`): Caddy sẽ bật HTTPS bằng chứng chỉ tự ký.

## Cập nhật bản mới

```bash
cd /opt/academy && git pull
cd deploy && ./backup.sh && docker compose up -d --build
```

Migration tự chạy khi `web` khởi động. Migration lỗi thì `web` không lên — xem `docker compose logs web`, không tự sửa dữ liệu bằng tay.

## Sao lưu và phục hồi

- Cron hằng ngày 02:00: `0 2 * * * cd /opt/academy/deploy && ./backup.sh`.
- Mỗi tuần chép thư mục `backups/` ra ngoài VPS (Google Drive của công ty hoặc máy khác). Sao lưu chỉ nằm trên cùng VPS thì mất VPS là mất hết.
- Phục hồi (dừng `web` trước để không ai ghi dữ liệu giữa chừng):

  ```bash
  docker compose stop web
  docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < backups/<file>.dump
  docker compose start web
  ```
- **Thử phục hồi một lần** trên máy khác trước khi coi là có sao lưu.

## VPS dùng chung Caddy (bản đang chạy thật của DEARMINE)

VPS `my-vps` đang chạy các app khác của DEARMINE trong `/opt/shared-caddy` (một Caddy chung `shared-caddy-1` giữ cổng 80/443, mạng docker `shared_web`). Academy chạy **riêng** ở `/opt/academy-app`, **không có Caddy riêng**, **không dùng chung PostgreSQL** với app nào.

**Không bao giờ** `down` / `restart` / build lại stack `/opt/shared-caddy` khi làm việc với Academy. Thứ duy nhất của stack đó mà Academy chạm vào là một khối trong `/opt/shared-caddy/Caddyfile`.

```
/opt/academy-app/
├── compose.yml -> src/deploy/shared-caddy/compose.yml   (symlink — đường dẫn trong file tính từ thư mục này)
├── backup.sh   -> src/deploy/backup.sh                  (symlink)
├── .env        bí mật, chmod 600 (không có DOMAIN — tên miền nằm trong Caddyfile chung)
├── src/        mã nguồn: chỉ web/ và deploy/. Thay được bất cứ lúc nào, không chứa dữ liệu
├── media/      nhạc + ảnh nền → gắn vào container ở /app/public/media (chỉ đọc)
└── backups/    file sao lưu (chmod 700)
```

| Dịch vụ | Nội dung |
|---|---|
| `db` | `postgres:16`, volume `academy_pgdata`, chỉ ở mạng riêng `academy_private` (`internal`, không ra internet), tên máy `academy-db`, giới hạn 512 MB, không công bố cổng |
| `academy-web` | ảnh `dearmine/academy:latest` build từ `src/web`; ở mạng riêng + mạng `shared_web` (để Caddy chung gọi `academy-web:3000`, và để ra internet khi đăng nhập Google); giới hạn 768 MB; không công bố cổng; có healthcheck (gọi `/login`, khai trong `web/Dockerfile`) |

Tên dịch vụ là `academy-web` chứ không phải `web`: compose lấy tên dịch vụ làm tên máy trên mọi mạng nó nối vào, tên chung chung sẽ lộ sang mạng dùng chung. Không có dịch vụ `seed` — **không nạp dữ liệu mẫu lên bản thật**; phòng ban, chủ đề, thư mục do Admin tạo trên giao diện.

### Cài lần đầu (đã làm 27/11/2026)

Máy lập trình không cần Docker; mọi lệnh `docker` chạy trên VPS. Từ gốc kho mã trên máy lập trình:

```bash
# 1. Mã nguồn (chỉ file đã commit của web/ và deploy/ — không có .env, node_modules, .next)
ssh my-vps 'mkdir -p /opt/academy-app/{src,media} && mkdir -p -m 700 /opt/academy-app/backups'
git archive --format=tar HEAD web deploy | ssh my-vps 'cd /opt/academy-app && rm -rf src.new && mkdir src.new && tar -x -C src.new && rm -rf src && mv src.new src && chmod -R go-w src'
ssh my-vps 'cd /opt/academy-app && ln -sfn src/deploy/shared-caddy/compose.yml compose.yml && ln -sfn src/deploy/backup.sh backup.sh'

# 2. Nhạc + ảnh (sinh bản -1200 trước, xem "File nhạc và ảnh")
tar -C web/public/media -chf - audio images | ssh my-vps 'cd /opt/academy-app/media && tar -x --no-same-owner -f - && chmod -R a+rX,go-w .'
```

Trên VPS:

```bash
cd /opt/academy-app
cp src/deploy/.env.example .env && chmod 600 .env && nano .env   # bỏ dòng DOMAIN; AUTH_URL=https://academy.example.com
docker compose build academy-web      # ~2 phút, lúc cao nhất dùng thêm ~1,6 GB RAM — xem `free -h` trước, VPS này RAM sát
docker compose up -d                  # migration tự chạy khi academy-web khởi động
docker compose ps                     # cả hai phải (healthy)
```

### Khối trong Caddyfile chung

Mẫu: `deploy/shared-caddy/Caddyfile.snippet`. `/opt/shared-caddy/Caddyfile` được gắn vào container Caddy **theo từng file**, nên chỉ được **nối thêm vào cuối** (`cat >>`); sửa bằng trình soạn thảo ghi-đè-file-mới (hoặc `sed -i`, `mv`) thì container vẫn thấy file cũ.

```bash
cd /opt/shared-caddy
cp Caddyfile "Caddyfile.bak-$(date +%y%m%d-%H%M)"
printf '
' >> Caddyfile && cat /opt/academy-app/src/deploy/shared-caddy/Caddyfile.snippet >> Caddyfile
docker exec shared-caddy-1 caddy validate --config /etc/caddy/Caddyfile   # lỗi → chép bản .bak đè lại (cat bak > Caddyfile), dừng
docker exec shared-caddy-1 caddy reload   --config /etc/caddy/Caddyfile   # reload, KHÔNG restart container
```

HSTS ở bản này là của đoạn dùng chung `(common)` trong Caddyfile đó (1 năm), không phải 6 tháng như `deploy/Caddyfile`. Caddy tự xin chứng chỉ khi bản ghi A của `academy.example.com` trỏ đúng IP VPS; thêm khối khi DNS chưa trỏ thì Caddy thử lại thưa dần (tới vài giờ một lần) — DNS trỏ xong muốn có chứng chỉ ngay thì chạy lại lệnh `caddy reload` ở trên kèm `--force`.

### Điền khoá Google / đổi `.env`

```bash
ssh my-vps nano /opt/academy-app/.env
ssh my-vps 'cd /opt/academy-app && docker compose up -d --no-deps --force-recreate academy-web'
```

Phải **tạo lại** container (`up --force-recreate`); `docker compose restart` không đọc lại `.env`. `--no-deps` để không đụng `db`.

### Cập nhật bản mới

```bash
# máy lập trình (đã commit, npm run check sạch)
git archive --format=tar HEAD web deploy | ssh my-vps 'cd /opt/academy-app && rm -rf src.new && mkdir src.new && tar -x -C src.new && rm -rf src && mv src.new src && chmod -R go-w src'
ssh my-vps 'cd /opt/academy-app && ./backup.sh && docker compose build academy-web && docker compose up -d --no-deps academy-web'
```

Đổi nhạc / ảnh: chép file vào `/opt/academy-app/media/` rồi `docker compose restart academy-web`.

### Sao lưu và phục hồi (bản Caddy chung)

- Cron: `/etc/cron.d/dearmine-academy-backup` chạy `/opt/academy-app/backup.sh` lúc 19:00 UTC (= 02:00 giờ Việt Nam; VPS chạy giờ UTC), log ở `/var/log/dearmine-academy-backup.log`, file ra `/opt/academy-app/backups/`, giữ 14 ngày.
- Phục hồi: như mục "Sao lưu và phục hồi" bên trên, chạy trong `/opt/academy-app`, thay `web` bằng `academy-web`.
- Vẫn phải chép `backups/` ra ngoài VPS mỗi tuần.

### Gỡ Academy khỏi VPS (khi cần)

`cd /opt/academy-app && docker compose down` (thêm `-v` là **xoá luôn cơ sở dữ liệu**), xoá khối `academy.example.com` khỏi `/opt/shared-caddy/Caddyfile` (chép bản `.bak` đè lại bằng `cat bak > Caddyfile` nếu từ đó chưa ai sửa gì khác) rồi `caddy validate` + `caddy reload`, xoá `/etc/cron.d/dearmine-academy-backup`.

## Kiểm tra sau khi triển khai

Bản Caddy chung: thay "ba dịch vụ" bằng hai dịch vụ `db`, `academy-web`; **không tự khởi động lại VPS để thử** (các app khác đang chạy thật) — thử bằng `docker compose restart` trong `/opt/academy-app`. Sau mỗi lần đụng Caddyfile chung, kiểm các app khác vẫn trả như trước: `for h in amz radar team news; do curl -s -o /dev/null -w "$h %{http_code}
" https://$app-khac.example.com/; done`.


- `https://<tên-miền>` có ổ khoá hợp lệ; `http://` tự chuyển sang `https://`.
- Đăng nhập Google được; email ngoài danh sách bị từ chối.
- Nhạc phát được, tua được; ảnh nền hiện.
- Một bài video YouTube và một bài Google Slides hiện trong khung nhúng (kiểm CSP không chặn).
- Từ ngoài VPS: `nc -zv <ip> 5432` **không** kết nối được.
- Khởi động lại VPS → ba dịch vụ tự lên, dữ liệu còn.
- Chạy `./backup.sh` ra file `.dump` khác 0 byte; phục hồi thử thành công.
