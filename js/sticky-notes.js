/* Ghi chú dán kiểu Sticky Notes: nhiều tờ, mỗi tờ là một cửa sổ nhỏ kéo đi được, đổi cỡ, đổi màu.
   Nội dung, vị trí, kích thước, màu và trạng thái mở/ẩn lưu trên trình duyệt (khoá "stickies").
   Kèm phần kéo thả dùng chung cho mọi bảng nổi (.float kéo bằng tiêu đề, .sticky kéo bằng thanh trên). */
(() => {
  /* Màu đầu ('') là mặc định: kính tối trung tính như các bảng khác; bấm chấm tròn để đổi sang màu */
  const COLORS = ['', '#f3b56c', '#e99c8c', '#a3cba6', '#8fc0f0', '#c9a6ee'];
  const box = () => document.getElementById('floats');
  let notes = A.store.get('stickies', null), zTop = 45;
  if (!notes) { const old = A.store.get('note-quick', ''); notes = old ? [make({ text: old, open: false })] : []; }

  function make(over) {
    const n = notes ? notes.length : 0;
    return Object.assign({ id: Date.now() + '-' + n, text: '', x: 150 + (n % 6) * 34, y: 130 + (n % 6) * 30, w: 280, h: 250, color: '', open: true }, over);
  }
  const save = () => A.store.set('stickies', notes);
  const find = el => notes.find(n => n.id === el.closest('.sticky').dataset.sid);
  const title = n => (n.text.trim().split('\n')[0] || 'Ghi chú mới').slice(0, 40);

  function html(n) {
    const x = Math.max(0, Math.min(n.x, innerWidth - 120)), y = Math.max(0, Math.min(n.y, innerHeight - 60));
    return `<section class="sticky ${n.color ? '' : 'plain'}" data-sid="${n.id}" style="left:${x}px;top:${y}px;width:${n.w}px;height:${n.h}px;${n.color ? '--c:' + n.color : ''}">
      <header class="sbar" data-drag>
        <button class="ghost-ic" data-act="sticky-new" aria-label="Thêm ghi chú" title="Thêm ghi chú">${A.icon('plus', 15)}</button>
        <span class="grow stitle">${A.esc(title(n))}</span>
        <button class="ghost-ic" data-act="sticky-color" aria-label="Đổi màu" title="Đổi màu"><i class="sdot"></i></button>
        <button class="ghost-ic" data-act="sticky-del" aria-label="Xoá ghi chú" title="Xoá ghi chú">${A.icon('trash', 15)}</button>
        <button class="ghost-ic" data-act="sticky-hide" aria-label="Ẩn ghi chú" title="Ẩn (không xoá)">${A.icon('close', 15)}</button>
      </header>
      <textarea data-sticky placeholder="Viết gì đó… tự lưu trên máy này.">${A.esc(n.text)}</textarea></section>`;
  }
  function show(n) {
    n.open = true;
    box().insertAdjacentHTML('beforeend', html(n));
    const el = box().lastElementChild; el.style.zIndex = ++zTop;
    sizeWatch.observe(el);
    return el;
  }
  /* Người dùng kéo góc để đổi cỡ → ghi lại */
  const sizeWatch = new ResizeObserver(list => {
    list.forEach(({ target }) => { const n = notes.find(x => x.id === target.dataset.sid); if (n && target.offsetWidth) { n.w = target.offsetWidth; n.h = target.offsetHeight; } });
    clearTimeout(sizeWatch.t); sizeWatch.t = setTimeout(save, 300);
  });

  /* Nút Ghi chú trên dock: đang có tờ mở thì ẩn hết; chưa có thì mở lại tất cả (hoặc tạo tờ đầu tiên) */
  A.acts.stickies = () => {
    const open = box().querySelectorAll('.sticky');
    if (open.length) { open.forEach(e => e.remove()); notes.forEach(n => n.open = false); }
    else { if (!notes.length) notes.push(make()); notes.forEach(show); }
    save();
  };
  A.acts['sticky-new'] = el => {
    const from = find(el), step = 30 + (notes.length % 6) * 16, n = make({ x: from.x + step, y: from.y + step }); // lệch dần để các tờ mới không đè khít lên nhau
    notes.push(n); show(n).querySelector('textarea').focus(); save();
  };
  A.acts['sticky-hide'] = el => { find(el).open = false; el.closest('.sticky').remove(); save(); };
  A.acts['sticky-del'] = el => {
    const n = find(el);
    if (n.text.trim() && !confirm('Xoá hẳn ghi chú này?')) return;
    notes = notes.filter(x => x !== n); el.closest('.sticky').remove(); save();
  };
  A.acts['sticky-color'] = el => {
    const n = find(el), win = el.closest('.sticky'); n.color = COLORS[(COLORS.indexOf(n.color) + 1) % COLORS.length];
    win.classList.toggle('plain', !n.color);
    if (n.color) win.style.setProperty('--c', n.color); else win.style.removeProperty('--c');
    save();
  };
  document.addEventListener('input', e => {
    if (!('sticky' in e.target.dataset)) return;
    const n = find(e.target); n.text = e.target.value;
    e.target.closest('.sticky').querySelector('.stitle').textContent = title(n); save();
  });

  /* ---------- Kéo thả dùng chung ---------- */
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const win = e.target.closest('.sticky, .float');
    if (!win) return;
    win.style.zIndex = ++zTop; // bấm vào là nổi lên trên
    const handle = e.target.closest('.sticky [data-drag], .float > h3');
    if (!handle || e.target.closest('button, input, textarea, a') || e.button !== 0) return;
    const r = win.getBoundingClientRect(), z = win.currentCSSZoom || 1;
    drag = { win, z, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
    win.classList.add('dragging'); handle.setPointerCapture(e.pointerId); e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    /* Giữ ít nhất một phần thanh tiêu đề trong màn hình để luôn kéo lại được */
    const x = Math.max(80 - drag.w, Math.min(e.clientX - drag.dx, innerWidth - 80)), y = Math.max(0, Math.min(e.clientY - drag.dy, innerHeight - 50));
    Object.assign(drag.win.style, { left: x / drag.z + 'px', top: y / drag.z + 'px', right: 'auto', bottom: 'auto' });
  });
  const drop = () => {
    if (!drag) return;
    const { win } = drag; win.classList.remove('dragging'); drag = null;
    if (win.classList.contains('sticky')) { const n = notes.find(x => x.id === win.dataset.sid); if (n) { n.x = win.offsetLeft; n.y = win.offsetTop; save(); } }
  };
  document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);

  /* Mở lại các tờ đang mở từ lần trước */
  notes.filter(n => n.open).forEach(show);
})();
