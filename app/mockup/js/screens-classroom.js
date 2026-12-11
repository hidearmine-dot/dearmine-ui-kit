/* Màn: Phòng học — xem slide / video / tài liệu / bài tập, mục lục bên trái, ghi chú bên phải */
(() => {
  let page = 0;

  /* Nội dung slide mẫu sinh theo tên bài — app thật sẽ hiện trang PDF/PPTX thật */
  const deck = (l, c) => [
    `<div class="s-title"><div class="eyebrow">${c.title}</div><h1>${l.t}</h1><p>${c.teacher} · ${l.min} phút</p></div>`,
    `<div class="s-list"><h2>Sau bài này bạn sẽ</h2><ol><li>Hiểu vì sao phần này quan trọng với công việc hằng ngày</li><li>Nắm được các bước làm theo đúng quy trình DEARMINE</li><li>Tự làm được một ví dụ nhỏ ngay trong hôm nay</li></ol></div>`,
    `<div class="s-big"><div class="eyebrow">Ý chính</div><h2>Làm ít bước hơn, nhưng <em>bước nào cũng có số liệu</em> đứng sau.</h2></div>`,
    `<div class="s-list"><h2>Cách làm từng bước</h2><ol><li>Đọc đề bài và ghi lại điều mình chưa rõ</li><li>Mở bảng mẫu trong Kho học liệu</li><li>Làm thử với một ví dụ thật của nhóm</li><li>Nhờ người hướng dẫn xem lại</li></ol></div>`,
    `<div class="s-big"><div class="eyebrow">Tóm tắt</div><h2>Hiểu việc → làm thử → hỏi lại. <em>Thế là đủ cho hôm nay.</em></h2></div>`,
  ];

  const stage = (l, c) => {
    if (l.type === 'video') return `<div class="canvas video"><button class="bigplay" data-act="fake-play">${A.icon('play', 30)}</button><div class="vbar"><span>03:12</span><div class="bar grow"><i style="width:26%"></i></div><span>${l.min}:00</span></div></div>`;
    if (l.type === 'doc') return `<div class="canvas paper"><h2>${l.t}</h2>${[92, 100, 84, 0, 97, 88, 100, 61, 0, 94, 78].map(w => w ? `<i style="width:${w}%"></i>` : '<br>').join('')}<small>Nhúng từ Google Docs</small></div>`;
    if (l.type === 'sheet') return `<div class="canvas paper grid"><h2>${l.t}</h2><table>${[0, 1, 2, 3, 4, 5].map(r => `<tr>${[0, 1, 2, 3, 4].map(k => r ? `<td>${k ? (r * 7 + k * 13) % 97 : 'Dòng ' + r}</td>` : `<th>${['Mã', 'Giá', 'Số bán', 'Điểm', 'Ghi chú'][k]}</th>`).join('')}</tr>`).join('')}</table><small>Nhúng từ Google Sheets</small></div>`;
    if (l.type === 'quiz') return `<div class="canvas quiz"><div class="eyebrow">Câu 1 / 5</div><h2>Điều nào nên làm đầu tiên khi nhận một việc mới?</h2>
      ${['Bắt tay làm ngay cho kịp hạn', 'Đọc đề và ghi lại điều chưa rõ', 'Chờ người khác làm mẫu'].map((o, i) => `<button class="opt" data-act="answer" data-ok="${i === 1 ? 1 : 0}">${o}</button>`).join('')}</div>`;
    const slides = deck(l, c); page = Math.min(page, slides.length - 1);
    return `<div class="canvas slide" style="--h:${c.hue}">${slides[page]}</div>
      <div class="pager"><button class="ghost-ic" data-act="page" data-d="-1" aria-label="Trang trước">${A.icon('left', 18)}</button>
      <div class="dots">${slides.map((_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('')}</div><small>${page + 1} / ${slides.length}</small>
      <button class="ghost-ic" data-act="page" data-d="1" aria-label="Trang sau">${A.icon('right', 18)}</button></div>`;
  };

  A.screens.learn = {
    render(arg) {
      const [cid, n] = (arg || '').split('/'), c = A.findCourse(cid), all = A.lessonsOf(c);
      const ix = Math.max(0, Math.min(+n || 0, all.length - 1)), l = all[ix], doneN = Math.round(all.length * c.progress / 100);
      const key = `${c.id}-${ix}`;
      if (!A._learn || A._learn.key !== key) page = 0; // sang bài khác thì về trang đầu
      A._learn = { c, ix, all, key };
      return `<div class="room rise">
        <aside class="glass outline"><a class="chip" href="#course/${c.id}">${A.icon('left', 14)} ${c.title}</a>
          <div class="bar" style="margin:14px 0 6px"><i style="width:${c.progress}%"></i></div><small>${doneN}/${all.length} bài đã xong</small>
          <div class="olist">${all.map((x, i) => `<a class="lesson ${i < doneN ? 'done' : ''} ${i === ix ? 'cur' : ''}" href="#learn/${c.id}/${i}"><span class="lic">${A.icon(i < doneN ? 'check' : x.type, 15)}</span><span class="grow">${x.t}</span><small>${x.min}'</small></a>`).join('')}</div></aside>
        <section class="glass stage">
          <header class="row between"><div class="row"><span class="tag">${A.typeName[l.type]}</span><b>Bài ${ix + 1} · ${l.t}</b></div>
            <div class="row"><button class="chip" data-act="timer-show">${A.icon('clock', 14)} <span data-timer>25:00</span></button>
            <button class="chip" data-act="focus-mode">${A.icon('focus', 14)} Tập trung</button></div></header>
          <div id="stage">${stage(l, c)}</div>
          <footer class="row between"><a class="btn line sm" href="#learn/${c.id}/${Math.max(0, ix - 1)}">${A.icon('left', 14)} Bài trước</a>
            <button class="btn" data-act="done-lesson">${A.icon('check', 14)} Xong bài, học tiếp</button></footer>
        </section>
        <aside class="glass notes"><h3>Ghi chú bài này</h3><textarea class="pad" data-note="${key}" placeholder="Điều mình vừa hiểu ra…">${A.esc(A.store.get('note-' + key, ''))}</textarea>
          <small>Tự lưu trên máy này.</small>
          <div class="soft tip">${A.icon('leaf', 16)}<span>Học 25 phút rồi nghỉ mắt 5 phút. <a href="#heal"><u>Thở một nhịp</u></a></span></div></aside>
      </div>`;
    },
  };

  const repaint = () => { const { c, ix, all } = A._learn; document.getElementById('stage').innerHTML = stage(all[ix], c); };
  A.acts.page = el => { page = Math.max(0, Math.min(4, page + +el.dataset.d)); repaint(); };
  A.acts['focus-mode'] = () => { const on = document.body.classList.toggle('focus'); if (on) A.toast('Chế độ tập trung — bấm Esc để thoát'); };
  A.acts['fake-play'] = () => A.toast('App thật sẽ phát video YouTube / Google Drive tại đây');
  A.acts.answer = el => { el.classList.add(el.dataset.ok === '1' ? 'ok' : 'no'); A.toast(el.dataset.ok === '1' ? 'Đúng rồi!' : 'Chưa đúng, thử lại nhé'); };
  A.acts['done-lesson'] = () => {
    const { c, ix, all } = A._learn;
    c.progress = Math.max(c.progress, Math.round((ix + 1) / all.length * 100)); page = 0;
    if (ix + 1 < all.length) location.hash = `#learn/${c.id}/${ix + 1}`;
    else { A.toast('Bạn đã xong cả khoá. Giỏi lắm!'); location.hash = `#course/${c.id}`; }
  };
  document.addEventListener('keydown', e => {
    if (!location.hash.startsWith('#learn') || e.target.matches('textarea,input')) return;
    if (e.key === 'ArrowRight') A.acts.page({ dataset: { d: 1 } });
    if (e.key === 'ArrowLeft') A.acts.page({ dataset: { d: -1 } });
  });
})();
