/* Khởi động: dựng dock + cụm trên, định tuyến theo hash, bắt hành động data-act */
(() => {
  const view = document.getElementById('view');

  const dock = [
    ['home', 'home', 'Không gian'], ['courses', 'book', 'Khoá học'], ['library', 'folder', 'Kho học liệu'],
    ['board', 'board', 'Bảng việc'], ['heal', 'leaf', 'Góc chữa lành'], null,
    ['@notes', 'note', 'Ghi chú'], ['@timer', 'clock', 'Đồng hồ tập trung'], ['@mixer', 'sliders', 'Âm thanh'], ['@mymusic', 'video', 'Nhạc của tôi'],['@scene', 'image', 'Cảnh nền'], ['@full', 'focus', 'Toàn màn hình'], null,
    ['admin', 'settings', 'Quản trị học liệu'],
  ];
  document.getElementById('dock').innerHTML = dock.map(d => {
    if (!d) return '<hr>';
    const [to, ic, tip] = d;
    if (to === '@timer') return `<button data-act="timer-show" data-tip="${tip}" aria-label="${tip}">${A.icon(ic)}</button>`;
    if (to === '@notes') return `<button data-act="stickies" data-tip="${tip}" aria-label="${tip}">${A.icon(ic)}</button>`;
    if (to === '@full') return `<button data-act="fullscreen" id="full-btn" data-tip="${tip}" aria-label="${tip}">${A.icon(ic)}</button>`;
    if (to[0] === '@') return `<button data-act="float" data-name="${to.slice(1)}" data-tip="${tip}" aria-label="${tip}">${A.icon(ic)}</button>`;
    return `<a href="#${to}" data-nav="${to}" data-tip="${tip}" aria-label="${tip}">${A.icon(ic)}</a>`;
  }).join('');

  document.getElementById('top').innerHTML = `
    <span class="pill hide-m" id="clock"></span>
    <span class="pill streak" title="Chuỗi ngày học">${A.icon('fire', 16)} ${A.user.streak} ngày</span>
    <a class="pill ico" href="#rank" data-nav="rank" aria-label="Xếp hạng và báo cáo">${A.icon('trophy', 18)}</a>
    <button class="pill ico hide-m" data-act="bell" aria-label="Thông báo">${A.icon('bell', 18)}<i class="dot"></i></button>
    <a class="pill" href="#login" title="Đăng xuất"><span class="avatar" style="width:24px;height:24px;font-size:11px">${A.user.name[0]}</span><span class="hide-m">${A.user.name}</span></a>`;
  /* Toàn màn hình: bấm nút trên dock hoặc phím F; Esc để thoát (trình duyệt tự xử lý) */
  A.acts.fullscreen = () => {
    const el = document.documentElement;
    if (!document.fullscreenEnabled || !el.requestFullscreen) return A.toast('Trình duyệt này không cho phóng toàn màn hình.');
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen().catch(() => A.toast('Chưa phóng to được. Thử bấm lại nhé.'));
  };
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement, b = document.getElementById('full-btn');
    b.classList.toggle('on', on); b.dataset.tip = on ? 'Thoát toàn màn hình' : 'Toàn màn hình'; b.setAttribute('aria-label', b.dataset.tip);
  });
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches('input,textarea,select')) A.acts.fullscreen();
  });
  A.acts.bell =() => A.toast('Chị Hà vừa giao bạn khoá "PPC Amazon từ số 0"');

  const tick = () => { const d = new Date(); document.getElementById('clock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  tick(); setInterval(tick, 20000);

  /* Hash dạng #ten-man/tham-so */
  function route() {
    const [name, ...rest] = (location.hash.slice(1) || 'home').split('/'), arg = rest.join('/');
    const key = A.screens[name] ? name : 'home', scr = A.screens[key];
    document.body.classList.toggle('bare', key === 'login');
    document.body.classList.remove('focus');
    try { view.innerHTML = scr.render(arg); if (scr.mount) scr.mount(arg); }
    catch (e) { console.error(e); view.innerHTML = `<section class="glass sheet"><h2>Màn này đang lỗi</h2><p class="mute">${e.message}</p></section>`; }
    view.scrollTop = 0;
    const group = { course: 'courses', learn: 'courses' }[key] || key;
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === group));
    A.timerPaint();
  }
  /* Vẽ lại màn đang xem: giữ vị trí cuộn, không chạy lại hiệu ứng vào màn */
  A.rerender = () => { const y = view.scrollTop; route(); view.classList.add('still'); view.scrollTop = y; };
  window.addEventListener('hashchange', () => view.classList.remove('still'));

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && A.acts[el.dataset.act]) { e.preventDefault(); A.acts[el.dataset.act](el, e); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('focus'); });

  A.setScene(A.store.get('scene', null) || (() => { try { return localStorage.getItem('dm-scene'); } catch (e) { return null; } })() || 'desk-lamp');
  A.paintPlayer();
  window.addEventListener('hashchange', route);
  route();
})();
