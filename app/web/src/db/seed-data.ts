// Dữ liệu mẫu, chép từ mockup/js/data.js. Chỉ dùng cho `npm run db:seed`.

/** Link mẫu công khai (file ví dụ của Google và phim mở Big Buck Bunny) — Admin thay bằng học liệu thật sau. */
export const SAMPLE_URL = {
  video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
  slides: "https://docs.google.com/presentation/d/1EAYk18WDjIG-zp_0vLm3CsfQh_i8eXc67Jo2O9C6Vuc/edit",
  doc: "https://docs.google.com/document/d/195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE/edit",
  sheet: "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit",
} as const;

export const DEPARTMENTS = ["Nghiên cứu", "PPC", "Thiết kế", "Nội dung", "Vận hành"];
export const CATEGORIES = ["Onboarding", "Amazon", "PPC", "Thiết kế", "Vận hành", "Kỹ năng"];
export const FOLDERS = ["Chung", "Amazon", "PPC", "Thiết kế", "Vận hành"];

export type SeedLessonType = "video" | "slides" | "doc" | "sheet" | "quiz";

export type SeedCourse = {
  slug: string;
  title: string;
  cat: string;
  teacher: string;
  hue: number;
  /** khoá gắn nhãn "Mới" trong mockup → ngày xuất bản là hôm nay; còn lại lùi 30 ngày */
  isNew: boolean;
  desc: string;
  /** [tên chương, bài viết gọn "loại|tên bài|số phút"] */
  chapters: [string, string[]][];
};

export const COURSES: SeedCourse[] = [
  { slug: "chao-mung", title: "Chào mừng đến DEARMINE", cat: "Onboarding", teacher: "Ban Nhân sự", hue: 22, isNew: false,
    desc: "Văn hoá, cách làm việc, công cụ nội bộ và những điều cần biết trong tuần đầu tiên.",
    chapters: [["Về chúng ta", ["video|Câu chuyện DEARMINE|8", "slides|Giá trị cốt lõi|12", "doc|Sổ tay nhân viên|15"]],
               ["Bắt đầu làm việc", ["slides|Công cụ nội bộ & tài khoản|10", "sheet|Lịch làm việc & OKR|6", "quiz|Kiểm tra cuối khoá|5"]]] },
  { slug: "nghien-cuu-30k", title: "Nghiên cứu sản phẩm Amazon 30K+", cat: "Amazon", teacher: "Anh Đức", hue: 150, isNew: false,
    desc: "Cách đọc ngách, chấm checklist 7 điều và dựng thang từ khoá để tìm sản phẩm có thể lên 30K+.",
    chapters: [["Đọc thị trường", ["video|Ngách là gì, vì sao chọn ngách|14", "slides|Checklist 30K+ 7 điều|22", "sheet|Bảng chấm điểm mẫu|8"]],
               ["Thang từ khoá", ["slides|Dựng thang N1 → N4|25", "video|Đọc số bán thật trên Helium|18", "doc|Ví dụ phân tích 1 ASIN|20", "quiz|Bài tập: chấm 3 mã|15"]]] },
  { slug: "ppc-tu-so-0", title: "PPC Amazon từ số 0", cat: "PPC", teacher: "Chị Hà", hue: 265, isNew: true,
    desc: "Cấu trúc chiến dịch, chọn từ khoá, đặt giá thầu và đọc báo cáo quảng cáo hằng tuần.",
    chapters: [["Nền tảng", ["video|Quảng cáo Amazon hoạt động thế nào|12", "slides|Cấu trúc chiến dịch chuẩn|20", "sheet|Mẫu kế hoạch ngân sách|10"]],
               ["Tối ưu", ["slides|Đọc báo cáo Search Term|18", "doc|Quy tắc tăng giảm bid|12", "quiz|Tình huống thực tế|10"]]] },
  { slug: "listing-a-plus", title: "Thiết kế listing & hình ảnh A+", cat: "Thiết kế", teacher: "Anh Khoa", hue: 338, isNew: true,
    desc: "Bố cục 7 ảnh chính, nội dung A+, và cách kể câu chuyện sản phẩm bằng hình.",
    chapters: [["Hình ảnh", ["slides|Bộ 7 ảnh chuẩn|18", "video|Phân tích listing đối thủ|16"]],
               ["Nội dung A+", ["slides|Các mô-đun A+ nên dùng|14", "doc|Checklist trước khi đăng|8", "quiz|Chấm 1 listing|10"]]] },
  { slug: "van-hanh-fba", title: "Quy trình vận hành kho FBA", cat: "Vận hành", teacher: "Chị Trang", hue: 200, isNew: false,
    desc: "Từ đặt hàng xưởng, tạo shipment đến theo dõi tồn kho và tránh hết hàng.",
    chapters: [["Nhập hàng", ["slides|Quy trình đặt hàng xưởng|15", "sheet|Bảng tính tồn kho|12", "video|Tạo shipment trên Seller Central|20"]],
               ["Theo dõi", ["doc|Xử lý khi hết hàng|10", "quiz|Kiểm tra quy trình|8"]]] },
  { slug: "viet-loi-nhan", title: "Viết lời nhắn tích cực cho hũ thẻ", cat: "Thiết kế", teacher: "Chị Linh", hue: 40, isNew: false,
    desc: "Giọng văn DEARMINE: ấm, thật, không sáo rỗng. Cách viết 60 lời nhắn cho một chủ đề.",
    chapters: [["Giọng văn", ["slides|Thế nào là một lời nhắn chạm|16", "doc|Bộ quy tắc giọng văn|12"]],
               ["Thực hành", ["video|Viết cùng nhau 10 thẻ|22", "sheet|Mẫu 60 thẻ theo chủ đề|10", "quiz|Nộp 10 lời nhắn|20"]]] },
  { slug: "ai-hang-ngay", title: "Dùng AI trong công việc hằng ngày", cat: "Kỹ năng", teacher: "Anh Đức", hue: 180, isNew: true,
    desc: "Giao việc cho AI đúng cách: viết brief, kiểm kết quả và ghép vào quy trình của nhóm.",
    chapters: [["Cơ bản", ["video|AI làm được gì, chưa làm được gì|12", "slides|Viết brief 5 dòng|15"]],
               ["Ứng dụng", ["slides|AI cho nghiên cứu sản phẩm|20", "doc|Thư viện câu lệnh của nhóm|10", "quiz|Bài tập brief|10"]]] },
  { slug: "giao-tiep-nhom", title: "Giao tiếp & phản hồi trong nhóm", cat: "Kỹ năng", teacher: "Ban Nhân sự", hue: 300, isNew: false,
    desc: "Cho và nhận phản hồi nhẹ nhàng mà rõ ràng. Họp ngắn, viết báo cáo gọn.",
    chapters: [["Phản hồi", ["slides|Mô hình phản hồi 3 bước|14", "video|Tình huống mẫu|12"]],
               ["Báo cáo", ["doc|Mẫu báo cáo tuần|8", "quiz|Tự đánh giá|6"]]] },
];

/** Mỗi bài quiz mẫu dùng chung 3 câu này. */
export const QUIZ_QUESTIONS: { question: string; options: string[]; correctIndex: number }[] = [
  { question: "Sau khi học xong một bài, việc nên làm đầu tiên là gì?",
    options: ["Ghi lại một, hai ý chính bằng lời của mình", "Chuyển ngay sang bài kế cho kịp tiến độ", "Đóng trang, để hôm sau tính"], correctIndex: 0 },
  { question: "Gặp chỗ chưa hiểu trong bài, cách làm nào hợp lý nhất?",
    options: ["Bỏ qua, coi như đã hiểu", "Xem lại phần đó, vẫn vướng thì hỏi người hướng dẫn", "Chờ tới bài kiểm tra rồi mới tìm hiểu"], correctIndex: 1 },
  { question: "Kiến thức của khoá này nên được dùng thế nào?",
    options: ["Để dành, khi nào cần mới mở lại", "Chỉ cần nhớ để làm bài tập", "Áp dụng thử vào một việc thật trong tuần"], correctIndex: 2 },
];

export type SeedResourceType = "video" | "slides" | "doc" | "sheet" | "pdf";

/** [tên, loại, thư mục, dòng phụ] — "pptx" trong mockup thành loại slides. */
export const RESOURCES: [string, SeedResourceType, string, string][] = [
  ["Sổ tay nhân viên 2026", "pdf", "Chung", "2,4 MB"],
  ["Checklist 30K+ 7 điều", "slides", "Amazon", "5,1 MB"],
  ["Bảng chấm ngách — mẫu", "sheet", "Amazon", "Google Sheets"],
  ["Quy tắc giọng văn DEARMINE", "doc", "Thiết kế", "Google Docs"],
  ["Hướng dẫn tạo shipment FBA", "video", "Vận hành", "18 phút"],
  ["Mẫu kế hoạch ngân sách PPC", "sheet", "PPC", "Google Sheets"],
  ["Báo cáo 5 sản phẩm tiềm năng — mẫu", "slides", "Amazon", "8,7 MB"],
  ["Bộ 7 ảnh listing chuẩn", "pdf", "Thiết kế", "12 MB"],
  ["Quy trình xử lý hết hàng", "doc", "Vận hành", "Google Docs"],
  ["Đọc báo cáo Search Term", "video", "PPC", "24 phút"],
  ["Lịch làm việc & OKR quý 4", "sheet", "Chung", "Google Sheets"],
  ["Thư viện câu lệnh AI của nhóm", "doc", "Chung", "Google Docs"],
  ["Tổng kết 30K+ tuần 46", "pdf", "Amazon", "6,2 MB"],
  ["Mẫu báo cáo tuần", "doc", "Chung", "Google Docs"],
];
