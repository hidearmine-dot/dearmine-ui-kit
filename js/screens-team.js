/* Màn: Bảng việc (kanban), Xếp hạng + Báo cáo, Quản trị học liệu, Đăng nhập */
(() => {
  /* ---------- Bảng việc ---------- */
  const cols = ['Cần học', 'Đang học', 'Đã xong'];
  A.screens.board = {
    render: () => `<section class="glass sheet rise">
      <div class="sheet-head"><div><div class="eyebrow">Kéo thẻ để đổi cột</div><h2>Bảng việc & bài tập</h2></div>
        <button class="btn line sm" data-act="add-task">${A.icon('plus', 14)} Thêm việc</button></div>
      <div class="kanban">${cols.map((n, i) => { const ts = A.tasks.filter(t => t.col === i); return `<div class="kcol" data-col="${i}">
        <div class="row between"><b>${n}</b><small>${ts.length}</small></div>
        ${ts.map(t => `<article class="kcard soft" draggable="true" data-id="${t.id}"><b>${t.t}</b><small>${t.course}</small>
          <span class="tag ${i === 2 ? 'sage' : t.due === 'Hôm nay' ? 'rose' : ''}">${t.due}</span></article>`).join('')}</div>`; }).join('')}</div></section>`,
    mount() {
      let drag = null;
      document.querySelectorAll('.kcard').forEach(c => c.addEventListener('dragstart', e => { drag = +c.dataset.id; e.dataTransfer.effectAllowed = 'move'; }));
      document.querySelectorAll('.kcol').forEach(col => {
        col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
        col.addEventListener('dragleave', () => col.classList.remove('over'));
        col.addEventListener('drop', e => { e.preventDefault(); const t = A.tasks.find(x => x.id === drag); if (t) { t.col = +col.dataset.col; A.rerender(); } });
      });
    },
  };
  A.acts['add-task'] = () => { A.tasks.push({ id: Date.now(), t: 'Việc mới — bấm để đặt tên', course: 'Việc riêng', due: 'Tuần này', col: 0 }); A.rerender(); };

  /* ---------- Xếp hạng + Báo cáo ---------- */
  A.screens.rank = {
    render() {
      const [a, b, c] = A.rank, max = Math.max(...A.week.map(w => w[1])), total = A.week.reduce((s, w) => s + w[1], 0);
      const pod = (p, pos) => `<div class="pod p${pos}"><span class="avatar">${p.n[0]}</span><b>${p.n}</b><small>${p.hours} giờ</small><div class="step">${pos}</div></div>`;
      return `<section class="glass sheet rankv rise">
        <div><div class="sheet-head"><div><div class="eyebrow">Tháng 11 · cả công ty</div><h2>Bảng xếp hạng</h2></div></div>
          <div class="podium">${pod(b, 2)}${pod(a, 1)}${pod(c, 3)}</div>
          <div class="rows">${A.rank.slice(3).map((p, i) => `<div class="drow"><small style="width:18px">${i + 4}</small><span class="avatar" style="width:28px;height:28px;font-size:11px">${p.n[0]}</span>
            <b class="grow">${p.n}</b><small class="hide-s">${p.dept}</small><small>${p.done} khoá</small><small style="color:var(--amber)">${p.hours} giờ</small></div>`).join('')}</div></div>
        <aside><div class="soft stat"><div class="eyebrow">Tuần này của bạn</div><h2>${total} giờ <small>· hạng 2</small></h2>
            <div class="chartb">${A.week.map(([n, h]) => `<div><i style="height:${Math.max(6, h / max * 100)}%" title="${h} giờ"></i><small>${n}</small></div>`).join('')}</div></div>
          <div class="soft stat"><div class="row between"><div><b style="font-size:22px">4</b><br><small>khoá đã xong</small></div><div><b style="font-size:22px">${A.user.streak}</b><br><small>ngày liên tiếp</small></div><div><b style="font-size:22px">86%</b><br><small>điểm bài tập</small></div></div></div>
          <div class="soft stat"><div class="eyebrow">Huy hiệu</div><div class="badges">${A.badges.map(([n, d, on]) => `<span class="${on ? 'on' : ''}" title="${d}">${A.icon(on ? 'trophy' : 'quiz', 18)}<small>${n}</small></span>`).join('')}</div></div></aside>
      </section>`;
    },
  };

  /* ---------- Quản trị học liệu ---------- */
  const draft = [{ type: 'slides', t: 'Giới thiệu khoá học' }, { type: 'video', t: 'Video hướng dẫn' }];
  A.screens.admin = {
    render: () => `<section class="glass sheet adminv rise">
      <div><div class="sheet-head"><div><div class="eyebrow">Chỉ Admin thấy màn này</div><h2>Đăng khoá học mới</h2></div></div>
        <label class="lb">Tên khoá học</label><div class="field"><input value="Đọc báo cáo Radar mỗi sáng"></div>
        <div class="two"><div><label class="lb">Chủ đề</label><div class="field"><select>${A.cats.slice(1).map(c => `<option>${c}</option>`).join('')}</select></div></div>
          <div><label class="lb">Người hướng dẫn</label><div class="field"><input value="${A.user.name}"></div></div></div>
        <label class="lb">Bài học</label>
        ${draft.map((d, i) => `<div class="field lrow"><span class="lic">${A.icon(d.type, 16)}</span><input value="${d.t}"><small>${A.typeName[d.type]}</small><button class="ghost-ic" data-act="rm-lesson" data-i="${i}" aria-label="Xoá bài">${A.icon('close', 14)}</button></div>`).join('')}
        <div class="dropzone">${A.icon('upload', 22)}<b>Kéo thả file PDF / PowerPoint vào đây</b><small>hoặc dán link YouTube, Google Drive, Docs, Sheets</small>
          <div class="row" style="justify-content:center;flex-wrap:wrap">${['slides', 'video', 'doc', 'sheet', 'quiz'].map(t => `<button class="chip" data-act="add-lesson" data-t="${t}">${A.icon('plus', 13)} ${A.typeName[t]}</button>`).join('')}</div></div>
        <label class="lb">Giao cho phòng ban</label>
        <div class="chips">${['Cả công ty', 'Nghiên cứu', 'PPC', 'Thiết kế', 'Nội dung', 'Vận hành'].map((d, i) => `<button class="chip ${i === 1 ? 'on' : ''}" data-act="tog">${d}</button>`).join('')}</div>
        <div class="row" style="margin-top:20px"><button class="btn" data-act="publish">Đăng khoá học</button><button class="btn line" data-act="publish">Lưu nháp</button></div></div>
      <aside><div class="eyebrow">Theo dõi tiến độ</div><h3 style="margin:6px 0 12px">Nghiên cứu sản phẩm Amazon 30K+</h3>
        ${A.rank.slice(0, 8).map((p, i) => { const v = [100, 45, 80, 60, 30, 100, 15, 0][i]; return `<div class="prow"><span class="avatar" style="width:26px;height:26px;font-size:11px">${p.n[0]}</span><span class="grow">${p.n}</span><div class="bar"><i style="width:${v}%"></i></div><small>${v}%</small></div>`; }).join('')}
        <button class="btn line sm" style="margin-top:14px" data-act="remind">${A.icon('bell', 14)} Nhắc người chưa học</button></aside>
    </section>`,
  };
  A.acts['add-lesson'] = el => { draft.push({ type: el.dataset.t, t: 'Bài mới — ' + A.typeName[el.dataset.t] }); A.rerender(); };
  A.acts['rm-lesson'] = el => { draft.splice(+el.dataset.i, 1); A.rerender(); };
  A.acts.tog = el => el.classList.toggle('on');
  A.acts.publish = () => A.toast('Bản mẫu: app thật sẽ lưu khoá học và báo cho người được giao');
  A.acts.remind = () => A.toast('Đã gửi lời nhắc nhẹ nhàng cho 3 người');

  /* ---------- Đăng nhập ---------- */
  A.screens.login = {
    render: () => `<section class="glass loginv rise">
      <span class="brand-mark" style="width:46px;height:46px;font-size:30px">d</span>
      <h2>Về lại <em>không gian</em> của bạn</h2><p class="mute">Học, làm việc và nghỉ ngơi cùng DEARMINE.</p>
      <label class="field">${A.icon('user', 16)}<input type="email" placeholder="Email công ty" autocomplete="off"></label>
      <a class="btn" href="#home" style="justify-content:center">Đăng nhập</a>
      <div class="or"><span>hoặc</span></div>
      <a class="btn line" href="#home" style="justify-content:center"><b style="color:var(--amber)">G</b> Tiếp tục với Google</a>
      <small>Chỉ dành cho thành viên DEARMINE.</small></section>`,
  };
})();
