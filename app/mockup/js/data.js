/* Dữ liệu mẫu cho mockup DEARMINE Academy — thay bằng dữ liệu thật khi làm app. */
window.A = window.A || {};

A.user = { name: 'Minh Anh', dept: 'Nghiên cứu sản phẩm', role: 'Admin', streak: 12 };

A.cats = ['Tất cả', 'Onboarding', 'Amazon', 'PPC', 'Thiết kế', 'Vận hành', 'Kỹ năng'];

/* Bài học viết gọn: "loại|tên bài|số phút" — loại: slides, video, doc, sheet, quiz */
A.courses = [
  { id: 'chao-mung', title: 'Chào mừng đến DEARMINE', cat: 'Onboarding', teacher: 'Ban Nhân sự', hours: 2, progress: 100, tag: 'Bắt buộc', hue: 22,
    desc: 'Văn hoá, cách làm việc, công cụ nội bộ và những điều cần biết trong tuần đầu tiên.',
    chapters: [['Về chúng ta', ['video|Câu chuyện DEARMINE|8', 'slides|Giá trị cốt lõi|12', 'doc|Sổ tay nhân viên|15']],
               ['Bắt đầu làm việc', ['slides|Công cụ nội bộ & tài khoản|10', 'sheet|Lịch làm việc & OKR|6', 'quiz|Kiểm tra cuối khoá|5']]] },
  { id: 'nghien-cuu-30k', title: 'Nghiên cứu sản phẩm Amazon 30K+', cat: 'Amazon', teacher: 'Anh Đức', hours: 6, progress: 45, tag: 'Bắt buộc', hue: 150,
    desc: 'Cách đọc ngách, chấm checklist 7 điều và dựng thang từ khoá để tìm sản phẩm có thể lên 30K+.',
    chapters: [['Đọc thị trường', ['video|Ngách là gì, vì sao chọn ngách|14', 'slides|Checklist 30K+ 7 điều|22', 'sheet|Bảng chấm điểm mẫu|8']],
               ['Thang từ khoá', ['slides|Dựng thang N1 → N4|25', 'video|Đọc số bán thật trên Helium|18', 'doc|Ví dụ phân tích 1 ASIN|20', 'quiz|Bài tập: chấm 3 mã|15']]] },
  { id: 'ppc-tu-so-0', title: 'PPC Amazon từ số 0', cat: 'PPC', teacher: 'Chị Hà', hours: 5, progress: 20, tag: 'Mới', hue: 265,
    desc: 'Cấu trúc chiến dịch, chọn từ khoá, đặt giá thầu và đọc báo cáo quảng cáo hằng tuần.',
    chapters: [['Nền tảng', ['video|Quảng cáo Amazon hoạt động thế nào|12', 'slides|Cấu trúc chiến dịch chuẩn|20', 'sheet|Mẫu kế hoạch ngân sách|10']],
               ['Tối ưu', ['slides|Đọc báo cáo Search Term|18', 'doc|Quy tắc tăng giảm bid|12', 'quiz|Tình huống thực tế|10']]] },
  { id: 'listing-a-plus', title: 'Thiết kế listing & hình ảnh A+', cat: 'Thiết kế', teacher: 'Anh Khoa', hours: 4, progress: 0, tag: 'Mới', hue: 338,
    desc: 'Bố cục 7 ảnh chính, nội dung A+, và cách kể câu chuyện sản phẩm bằng hình.',
    chapters: [['Hình ảnh', ['slides|Bộ 7 ảnh chuẩn|18', 'video|Phân tích listing đối thủ|16']],
               ['Nội dung A+', ['slides|Các mô-đun A+ nên dùng|14', 'doc|Checklist trước khi đăng|8', 'quiz|Chấm 1 listing|10']]] },
  { id: 'van-hanh-fba', title: 'Quy trình vận hành kho FBA', cat: 'Vận hành', teacher: 'Chị Trang', hours: 3, progress: 70, tag: '', hue: 200,
    desc: 'Từ đặt hàng xưởng, tạo shipment đến theo dõi tồn kho và tránh hết hàng.',
    chapters: [['Nhập hàng', ['slides|Quy trình đặt hàng xưởng|15', 'sheet|Bảng tính tồn kho|12', 'video|Tạo shipment trên Seller Central|20']],
               ['Theo dõi', ['doc|Xử lý khi hết hàng|10', 'quiz|Kiểm tra quy trình|8']]] },
  { id: 'viet-loi-nhan', title: 'Viết lời nhắn tích cực cho hũ thẻ', cat: 'Thiết kế', teacher: 'Chị Linh', hours: 3, progress: 10, tag: '', hue: 40,
    desc: 'Giọng văn DEARMINE: ấm, thật, không sáo rỗng. Cách viết 60 lời nhắn cho một chủ đề.',
    chapters: [['Giọng văn', ['slides|Thế nào là một lời nhắn chạm|16', 'doc|Bộ quy tắc giọng văn|12']],
               ['Thực hành', ['video|Viết cùng nhau 10 thẻ|22', 'sheet|Mẫu 60 thẻ theo chủ đề|10', 'quiz|Nộp 10 lời nhắn|20']]] },
  { id: 'ai-hang-ngay', title: 'Dùng AI trong công việc hằng ngày', cat: 'Kỹ năng', teacher: 'Anh Đức', hours: 4, progress: 0, tag: 'Mới', hue: 180,
    desc: 'Giao việc cho AI đúng cách: viết brief, kiểm kết quả và ghép vào quy trình của nhóm.',
    chapters: [['Cơ bản', ['video|AI làm được gì, chưa làm được gì|12', 'slides|Viết brief 5 dòng|15']],
               ['Ứng dụng', ['slides|AI cho nghiên cứu sản phẩm|20', 'doc|Thư viện câu lệnh của nhóm|10', 'quiz|Bài tập brief|10']]] },
  { id: 'giao-tiep-nhom', title: 'Giao tiếp & phản hồi trong nhóm', cat: 'Kỹ năng', teacher: 'Ban Nhân sự', hours: 2, progress: 0, tag: '', hue: 300,
    desc: 'Cho và nhận phản hồi nhẹ nhàng mà rõ ràng. Họp ngắn, viết báo cáo gọn.',
    chapters: [['Phản hồi', ['slides|Mô hình phản hồi 3 bước|14', 'video|Tình huống mẫu|12']],
               ['Báo cáo', ['doc|Mẫu báo cáo tuần|8', 'quiz|Tự đánh giá|6']]] },
];

A.docs = [
  { t: 'Sổ tay nhân viên 2026', type: 'pdf', folder: 'Chung', size: '2,4 MB', date: '12/11', pin: 1 },
  { t: 'Checklist 30K+ 7 điều', type: 'pptx', folder: 'Amazon', size: '5,1 MB', date: '20/11', pin: 1 },
  { t: 'Bảng chấm ngách — mẫu', type: 'sheet', folder: 'Amazon', size: 'Google Sheets', date: '21/11', pin: 0 },
  { t: 'Quy tắc giọng văn DEARMINE', type: 'doc', folder: 'Thiết kế', size: 'Google Docs', date: '02/11', pin: 1 },
  { t: 'Hướng dẫn tạo shipment FBA', type: 'video', folder: 'Vận hành', size: '18 phút', date: '28/10', pin: 0 },
  { t: 'Mẫu kế hoạch ngân sách PPC', type: 'sheet', folder: 'PPC', size: 'Google Sheets', date: '15/11', pin: 0 },
  { t: 'Báo cáo 5 sản phẩm tiềm năng — mẫu', type: 'pptx', folder: 'Amazon', size: '8,7 MB', date: '22/11', pin: 0 },
  { t: 'Bộ 7 ảnh listing chuẩn', type: 'pdf', folder: 'Thiết kế', size: '12 MB', date: '05/11', pin: 0 },
  { t: 'Quy trình xử lý hết hàng', type: 'doc', folder: 'Vận hành', size: 'Google Docs', date: '09/11', pin: 0 },
  { t: 'Đọc báo cáo Search Term', type: 'video', folder: 'PPC', size: '24 phút', date: '18/11', pin: 0 },
  { t: 'Lịch làm việc & OKR quý 4', type: 'sheet', folder: 'Chung', size: 'Google Sheets', date: '01/10', pin: 0 },
  { t: 'Thư viện câu lệnh AI của nhóm', type: 'doc', folder: 'Chung', size: 'Google Docs', date: '19/11', pin: 0 },
  { t: 'Tổng kết 30K+ tuần 46', type: 'pdf', folder: 'Amazon', size: '6,2 MB', date: '16/11', pin: 0 },
  { t: 'Mẫu báo cáo tuần', type: 'doc', folder: 'Chung', size: 'Google Docs', date: '03/11', pin: 0 },
];

A.tasks = [
  { id: 1, t: 'Xem bài "Dựng thang N1 → N4"', course: 'Nghiên cứu sản phẩm 30K+', due: 'Hôm nay', col: 0 },
  { id: 2, t: 'Nộp bài tập chấm 3 mã', course: 'Nghiên cứu sản phẩm 30K+', due: '26/11', col: 0 },
  { id: 3, t: 'Đọc bộ quy tắc giọng văn', course: 'Viết lời nhắn tích cực', due: '28/11', col: 0 },
  { id: 4, t: 'Cấu trúc chiến dịch chuẩn', course: 'PPC Amazon từ số 0', due: 'Hôm nay', col: 1 },
  { id: 5, t: 'Bảng tính tồn kho', course: 'Vận hành kho FBA', due: '25/11', col: 1 },
  { id: 6, t: 'Kiểm tra cuối khoá Onboarding', course: 'Chào mừng đến DEARMINE', due: 'Xong 18/11', col: 2 },
  { id: 7, t: 'Checklist 30K+ 7 điều', course: 'Nghiên cứu sản phẩm 30K+', due: 'Xong 20/11', col: 2 },
];

A.rank = [
  { n: 'Thu Hà', dept: 'PPC', hours: 18.5, done: 5, streak: 21 },
  { n: 'Minh Anh', dept: 'Nghiên cứu', hours: 16, done: 4, streak: 12 },
  { n: 'Quốc Khoa', dept: 'Thiết kế', hours: 14.5, done: 4, streak: 9 },
  { n: 'Ngọc Linh', dept: 'Nội dung', hours: 12, done: 3, streak: 15 },
  { n: 'Huyền Trang', dept: 'Vận hành', hours: 11, done: 3, streak: 7 },
  { n: 'Gia Bảo', dept: 'Nghiên cứu', hours: 9.5, done: 2, streak: 4 },
  { n: 'Phương Vy', dept: 'Thiết kế', hours: 8, done: 2, streak: 6 },
  { n: 'Tuấn Kiệt', dept: 'PPC', hours: 6.5, done: 2, streak: 3 },
  { n: 'Khánh An', dept: 'Vận hành', hours: 5, done: 1, streak: 2 },
  { n: 'Bảo Ngọc', dept: 'Nội dung', hours: 3.5, done: 1, streak: 1 },
];

A.week = [['T2', 2.5], ['T3', 1], ['T4', 3], ['T5', 2], ['T6', 3.5], ['T7', 1.5], ['CN', 0.5]];

A.badges = [['Khởi đầu', 'Xong khoá đầu tiên', 1], ['Bền bỉ', '7 ngày liên tiếp', 1], ['Thợ săn ngách', 'Xong khoá 30K+', 0], ['Người chia sẻ', 'Đăng 1 học liệu', 1], ['Tĩnh tâm', '10 lần thở sâu', 0]];

A.quotes = [
  'Bạn không cần học hết hôm nay. Chỉ cần hơn hôm qua một chút.',
  'Nghỉ một nhịp cũng là một phần của công việc.',
  'Việc khó đang dạy bạn điều gì đó. Cứ từ từ.',
  'Bạn đã đi xa hơn bạn nghĩ rồi đấy.',
  'Hít vào. Thở ra. Rồi làm việc tiếp theo, chỉ một việc thôi.',
  'Sai một lần không xoá được những lần bạn làm đúng.',
  'Hôm nay bạn đủ rồi. Thật đấy.',
  'Chậm mà vững vẫn là đang tiến.',
];

/* f: [kiểu lọc, tần số] — tiếng sinh bằng WebAudio; không có f = chưa có tiếng trong mockup */
A.sounds = [
  { id: 'rain', n: 'Mưa rơi', f: ['highpass', 1400] },
  { id: 'wave', n: 'Sóng biển', f: ['lowpass', 500], lfo: 0.12 },
  { id: 'wind', n: 'Gió', f: ['bandpass', 320], lfo: 0.07 },
  { id: 'stream', n: 'Suối chảy', f: ['bandpass', 2200] },
  { id: 'fire', n: 'Lửa trại' }, { id: 'bird', n: 'Chim hót' }, { id: 'cafe', n: 'Quán cà phê' }, { id: 'keys', n: 'Bàn phím' },
];

/* Nhạc thật, đã tải về mockup/audio/<tâm trạng>/<tên file>.mp3. Mỗi bài viết "tên bài|tác giả|tên file".
   Lo-fi: Pixabay (Pixabay Content License, không bắt buộc ghi tên).
   Jazz, Thư giãn: Kevin MacLeod, incompetech.com — CC BY 4.0, BẮT BUỘC ghi tên tác giả.
   Chọn tâm trạng sẽ đổi cả danh sách nhạc lẫn cảnh nền cùng nhóm. */
A.trackInfo = (s, mood) => { const [t, by, file] = s.split('|'); return { t, by, src: `audio/${mood}/${file}.mp3` }; };
A.moods = [
  { id: 'lofi', n: 'Lo-fi', hint: 'Nhịp chậm, êm, để tập trung', tracks: ['Lofi Sunny Cafe|alex-morgan|lofi-sunny-cafe', 'Lofi Chill|danyvin|lofi-chill', 'Lofi Midnight Club|alex-morgan|lofi-midnight-club',
    'Beautiful Lofi|ZephiraMusic|beautiful-lofi', 'Lofi Coffee Shop|alex-morgan|lofi-coffee-shop', 'Lofi Focus|ZephiraMusic|lofi-focus'] },
  { id: 'jazz', n: 'Jazz', hint: 'Ấm, có nhịp, hợp việc nhẹ', tracks: ['Lobby Time|Kevin MacLeod|lobby-time', 'Bass Walker|Kevin MacLeod|bass-walker', 'Airport Lounge|Kevin MacLeod|airport-lounge',
    'Night on the Docks|Kevin MacLeod|night-on-the-docks-sax', 'Cool Vibes|Kevin MacLeod|cool-vibes'] },
  { id: 'relax', n: 'Thư giãn', hint: 'Piano và nhạc nền để nghỉ, thở', tracks: ['Meditation Impromptu|Kevin MacLeod|meditation-impromptu-01', 'Dreamy Flashback|Kevin MacLeod|dreamy-flashback', 'Wholesome|Kevin MacLeod|wholesome',
    'Clean Soul|Kevin MacLeod|clean-soul', 'Ethereal Relaxation|Kevin MacLeod|ethereal-relaxation'] },
];

/* Tiện ích dữ liệu */
A.lessonsOf = c => c.chapters.flatMap(([, ls]) => ls.map(s => { const [type, t, min] = s.split('|'); return { type, t, min: +min }; }));
A.findCourse = id => A.courses.find(c => c.id === id) || A.courses[1];
A.typeName = { slides: 'Slide', video: 'Video', doc: 'Tài liệu', sheet: 'Bảng tính', quiz: 'Bài tập', pdf: 'PDF', pptx: 'PowerPoint' };
