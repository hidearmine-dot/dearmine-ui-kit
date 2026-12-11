/* Màn: Không gian (trang chủ), Thư viện khoá học, Chi tiết khoá, Kho học liệu */
(() => {
  const pct = c => `<div class="bar"><i style="width:${c.progress}%"></i></div>`;
  const cover = (c, extra = '') => `<div class="cover" style="--h:${c.hue}" data-l="${c.title[0]}">${c.tag ? `<span class="tag">${c.tag}</span>` : ''}${extra}</div>`;
  const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Buổi trưa an lành' : h < 18 ? 'Chào buổi chiều' : 'Buổi tối dịu nhé'; };

  /* ---------- Không gian ---------- */
  A.screens.home = {
    render() {
      const c = A.findCourse('nghien-cuu-30k'), today = A.tasks.filter(t => t.due === 'Hôm nay');
      const d = new Date(), quote = A.quotes[d.getDate() % A.quotes.length];
      return `<div class="home rise">
        <header class="hello">
          <div class="eyebrow">${d.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1>${hello()},<br><em>${A.user.name}</em>.</h1>
          <p class="lead">Hôm nay học một chút, làm một chút, và nhớ thở nữa.</p>
          <div class="week">${A.week.map(([n, h], i) => `<span class="${h >= 1 ? 'hit' : ''} ${i === 6 ? 'now' : ''}"><i></i>${n}</span>`).join('')}</div>
        </header>
        <section class="glass tile timer-tile">
          <div class="ring" data-timer-ring><div><b data-timer>25:00</b><small data-timer-mode>TẬP TRUNG</small></div></div>
          <div class="row"><button class="btn" data-act="timer-toggle"></button><button class="btn line sm" data-act="timer-reset">Đặt lại</button></div>
          <small>Đã xong ${A.timer.rounds} phiên hôm nay</small>
        </section>
        <a class="glass tile resume" href="#learn/${c.id}/3">
          ${cover(c)}
          <div><div class="eyebrow">Học tiếp</div><h3>${c.title}</h3><small>Bài 4 · Dựng thang N1 → N4 · 25 phút</small>
          <div class="row" style="margin-top:12px">${pct(c).replace('class="bar"', 'class="bar grow"')}<small>${c.progress}%</small></div></div>
        </a>
        <section class="glass tile">
          <div class="row between"><h3>Việc hôm nay</h3><a class="chip" href="#board">Bảng việc</a></div>
          <ul class="todo">${today.map(t => `<li><i></i><div><b>${t.t}</b><small>${t.course}</small></div></li>`).join('')}
          <li class="add"><i></i><small>Thêm một việc nhỏ…</small></li></ul>
        </section>
        <a class="glass tile jar" href="#heal">
          <div class="eyebrow">Lời nhắn hôm nay</div>
          <p>“${quote}”</p>
          <small>${A.icon('leaf', 14)} Ghé góc chữa lành</small>
        </a>
      </div>`;
    },
    mount() { A.timerPaint(); },
  };

  /* ---------- Thư viện khoá học ---------- */
  let cat = 'Tất cả', q = '';
  const cards = () => {
    const list = A.courses.filter(c => (cat === 'Tất cả' || c.cat === cat) && c.title.toLowerCase().includes(q.toLowerCase()));
    if (!list.length) return `<p class="mute empty">Không có khoá nào khớp. Thử từ khoá khác nhé.</p>`;
    return list.map(c => `<a class="ccard" href="#course/${c.id}">${cover(c)}
      <small>${c.cat} · ${c.teacher}</small><h3>${c.title}</h3>
      <div class="row"><div class="bar grow"><i style="width:${c.progress}%"></i></div><small>${c.progress === 100 ? 'Hoàn thành' : c.progress ? c.progress + '%' : A.lessonsOf(c).length + ' bài · ' + c.hours + ' giờ'}</small></div></a>`).join('');
  };
  A.screens.courses = {
    render: () => `<section class="glass sheet rise">
      <div class="sheet-head"><div><div class="eyebrow">Học viện</div><h2>Thư viện khoá học</h2></div>
        <label class="field" style="width:min(300px,100%)">${A.icon('search', 16)}<input id="q" placeholder="Tìm khoá học…" value="${A.esc(q)}"></label></div>
      <div class="chips">${A.cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-act="cat">${c}</button>`).join('')}</div>
      <div class="cgrid" id="cgrid">${cards()}</div></section>`,
    mount() { document.getElementById('q').addEventListener('input', e => { q = e.target.value; document.getElementById('cgrid').innerHTML = cards(); }); },
  };
  A.acts.cat = el => { cat = el.textContent; el.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el)); document.getElementById('cgrid').innerHTML = cards(); };

  /* ---------- Chi tiết khoá ---------- */
  A.screens.course = {
    render(id) {
      const c = A.findCourse(id), all = A.lessonsOf(c), doneN = Math.round(all.length * c.progress / 100);
      let i = 0;
      const chapters = c.chapters.map(([name, ls], ci) => `<div class="chapter"><div class="eyebrow">Chương ${ci + 1} · ${name}</div>${ls.map(() => {
        const l = all[i], n = i++, done = n < doneN;
        return `<a class="lesson ${done ? 'done' : ''} ${n === doneN ? 'next' : ''}" href="#learn/${c.id}/${n}">
          <span class="lic">${A.icon(done ? 'check' : l.type, 17)}</span><b class="grow">${l.t}</b><small>${A.typeName[l.type]} · ${l.min} phút</small></a>`;
      }).join('')}</div>`).join('');
      return `<section class="glass sheet detail rise">
        <aside>${cover(c)}<a class="chip" href="#courses" style="margin-top:14px">${A.icon('left', 14)} Tất cả khoá</a>
          <h2>${c.title}</h2><p class="mute">${c.desc}</p>
          <div class="meta"><span><b>${all.length}</b>bài học</span><span><b>${c.hours}h</b>thời lượng</span><span><b>${c.progress}%</b>đã xong</span></div>
          ${pct(c)}
          <div class="row" style="margin-top:16px"><span class="avatar">${c.teacher.split(' ').pop()[0]}</span><div><b>${c.teacher}</b><br><small>Người hướng dẫn</small></div></div>
          <a class="btn" style="margin-top:20px" href="#learn/${c.id}/${Math.min(doneN, all.length - 1)}">${A.icon('play', 14)} ${c.progress ? 'Học tiếp' : 'Bắt đầu học'}</a>
        </aside>
        <div class="chapters">${chapters}</div></section>`;
    },
  };

  /* ---------- Kho học liệu ---------- */
  const lib = { folder: 'Tất cả', type: 'all', sel: 0 };
  const folders = ['Tất cả', ...new Set(A.docs.map(d => d.folder))];
  const types = [['all', 'Mọi loại'], ['pdf', 'PDF'], ['pptx', 'PowerPoint'], ['video', 'Video'], ['doc', 'Docs'], ['sheet', 'Sheets']];
  A.screens.library = {
    render() {
      const list = A.docs.filter(d => (lib.folder === 'Tất cả' || d.folder === lib.folder) && (lib.type === 'all' || d.type === lib.type));
      const s = A.docs[lib.sel] || A.docs[0];
      return `<section class="glass sheet lib rise">
        <aside><div class="eyebrow">Thư mục</div>${folders.map(f => `<button class="frow ${f === lib.folder ? 'on' : ''}" data-act="lib" data-k="folder" data-v="${f}">${A.icon('folder', 16)}<span class="grow">${f}</span><small>${f === 'Tất cả' ? A.docs.length : A.docs.filter(d => d.folder === f).length}</small></button>`).join('')}
          <a class="btn line sm" href="#admin" style="margin-top:16px">${A.icon('upload', 14)} Đăng học liệu</a></aside>
        <div class="grow"><div class="sheet-head"><div><div class="eyebrow">Tài liệu lẻ, tra nhanh</div><h2>Kho học liệu</h2></div></div>
          <div class="chips">${types.map(([k, n]) => `<button class="chip ${k === lib.type ? 'on' : ''}" data-act="lib" data-k="type" data-v="${k}">${n}</button>`).join('')}</div>
          <div class="rows">${list.map(d => { const ix = A.docs.indexOf(d); return `<button class="drow ${ix === lib.sel ? 'on' : ''}" data-act="lib" data-k="sel" data-v="${ix}">
            <span class="lic t-${d.type}">${A.icon(d.type, 17)}</span><b class="grow">${d.t}</b><small class="hide-s">${d.folder}</small><small class="hide-s">${d.size}</small><small>${d.date}</small>
            <span class="pinb ${d.pin ? 'on' : ''}" data-act="pin" data-i="${ix}" title="Ghim">${A.icon('pin', 15)}</span></button>`; }).join('') || '<p class="mute empty">Thư mục này chưa có tài liệu loại đó.</p>'}</div></div>
        <aside class="preview soft"><div class="pv t-${s.type}">${A.icon(s.type, 40)}</div><span class="tag">${A.typeName[s.type]}</span><h3>${s.t}</h3>
          <small>${s.folder} · ${s.size} · cập nhật ${s.date}</small>
          <button class="btn" style="margin-top:14px" data-act="open-doc">Mở xem</button><button class="btn line sm" data-act="to-board">Thêm vào việc cần học</button></aside>
      </section>`;
    },
  };
  A.acts.lib = el => { lib[el.dataset.k] = el.dataset.k === 'sel' ? +el.dataset.v : el.dataset.v; A.rerender(); };
  A.acts.pin = (el, e) => { e.stopPropagation(); const d = A.docs[+el.dataset.i]; d.pin = d.pin ? 0 : 1; A.rerender(); };
  A.acts['open-doc'] = () => A.toast('App thật sẽ mở trình xem PDF / slide / video ngay tại đây');
  A.acts['to-board'] = () => { const d = A.docs[lib.sel]; A.tasks.push({ id: Date.now(), t: 'Đọc: ' + d.t, course: 'Kho học liệu', due: 'Tuần này', col: 0 }); A.toast('Đã thêm vào Bảng việc'); };
})();
