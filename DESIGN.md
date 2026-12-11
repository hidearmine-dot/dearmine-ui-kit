# Quy tắc thiết kế

## Ý chính
1. **Không có trang nền trắng.** Mọi màn nằm trên cảnh nền toàn màn hình + lớp tối (`.scene-shade`) + bảng kính mờ.
2. **Không gian sống xuyên trang.** Cảnh nền, nhạc, đồng hồ, bảng nổi nằm ở khung chung; đổi trang chỉ thay `#view`.
3. **Điều hướng bằng icon.** Dock dọc bên trái, cụm nhỏ góc trên phải, thanh nhạc dưới giữa. Không menu chữ, không thanh bên.
4. **Tiện ích là bảng nổi** (ghi chú, đồng hồ, âm thanh, cảnh nền): mở chồng lên màn đang xem, kéo được bằng tiêu đề.

## Token (`css/base.css`)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--ink` | `#f7efe4` | Chữ chính (kem) |
| `--mute` | kem 62% | Chữ phụ |
| `--faint` | kem 38% | Chữ mờ, gợi ý |
| `--glass` | `rgba(20,17,22,.66)` + blur 22px | Bảng kính |
| `--glass-soft` | trắng 6% | Thẻ con trong bảng |
| `--line` | trắng 12% | Viền |
| `--amber` | `#f3b56c` | **Màu nhấn duy nhất** |
| `--rose` | `#e99c8c` | Việc gấp, cảnh báo |
| `--sage` | `#a3cba6` | Đã xong |
| Bo góc | 26 / 16 / 10 px | Bảng / thẻ / chi tiết nhỏ |
| `--display` | Fraunces | Tiêu đề, lời chào, số lớn |
| `--body` | Be Vietnam Pro | Nội dung, nút, nhãn |

Slide / tài liệu nhúng: khung nền kem `#f8f1e6` hoặc khung nhúng bo 18px, tỉ lệ 16:9.

## Thành phần
- `.glass` bảng kính · `.soft` thẻ con · `.btn` nút cam đặc (mỗi khu một nút chính) · `.btn.line` nút viền
- `.chip` nhãn lọc bấm được · `.tag` nhãn trạng thái · `.field` ô nhập · `.eyebrow` dòng nhỏ chữ hoa hổ phách trên tiêu đề
- `.pill` nút tròn ở cụm trên · `.dock` thanh icon · `.player` thanh nhạc · `.float` bảng nổi · `.sticky` ghi chú dán · `.toast` thông báo 2 giây dưới giữa

## Trạng thái phải có ở màn có dữ liệu
| Trạng thái | Cách hiện |
|---|---|
| Đang tải | Khung kính giữ đúng kích thước, bên trong thanh mờ nhấp nháy. Không vòng xoay toàn màn |
| Rỗng | Một câu nhẹ nhàng + một nút hành động |
| Lỗi | Nói rõ điều gì hỏng + nút "Thử lại". Không hiện mã lỗi kỹ thuật |
| Thành công | Toast 2 giây dưới giữa |

## Lời lẽ
Ngắn, ấm, không ra lệnh. Xưng "bạn", app tự xưng "mình". Nút ghi đúng việc nó làm ("Xong bài, học tiếp", không "OK").

## Truy cập & thiết bị
- Nút chỉ có icon phải có `aria-label` + chú thích khi di chuột.
- Dùng được bằng bàn phím; Esc đóng bảng nổi.
- Tôn trọng `prefers-reduced-motion`.
- ≤ 760px: dock thành thanh ngang dưới cùng, nội dung một cột.
