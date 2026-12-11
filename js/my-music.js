/* Bảng nổi "Nhạc của tôi": dán link YouTube (video hoặc playlist) để nghe riêng, lưu lại các link đã dán trên máy này.
   Dùng trình phát nhúng chính thức của YouTube nên có thể có quảng cáo, và video nào chủ kênh chặn nhúng thì không phát được. */
(() => {
  let cur = null; // link đang phát

  /* Nhận các dạng: youtu.be/ID, watch?v=ID, /shorts/ID, /live/ID, /embed/ID, music.youtube.com, và ?list=... */
  function parse(raw) {
    let u;
    try { u = new URL(raw.trim().replace(/^(?!https?:\/\/)/, 'https://')); } catch (e) { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    if (host !== 'youtube.com' && host !== 'youtu.be' && host !== 'youtube-nocookie.com') return null;
    const seg = u.pathname.split('/').filter(Boolean);
    const v = host === 'youtu.be' ? seg[0] : u.searchParams.get('v') || (['shorts', 'live', 'embed'].includes(seg[0]) ? seg[1] : null);
    const list = u.searchParams.get('list');
    const ok = s => /^[\w-]{6,64}$/.test(s || '');
    if (!ok(v) && !ok(list)) return null;
    return { v: ok(v) ? v : null, list: ok(list) ? list : null };
  }
  function embedSrc(p) {
    const q = new URLSearchParams({ autoplay: 1, rel: 0 });
    if (p.list) q.set('list', p.list);
    return `https://www.youtube-nocookie.com/embed/${p.v || 'videoseries'}?${q}`;
  }

  const saved = () => A.store.get('yt', []);
  const short = u => u.replace(/^https?:\/\/(www\.|m\.)?/, '');
  const frame = url => { const p = parse(url); return p ? `<iframe src="${embedSrc(p)}" title="Trình phát YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>` : ''; };
  const listHtml = () => saved().map((u, i) => `<div class="yrow ${u === cur ? 'on' : ''}">
      <button class="grow" data-act="yt-open" data-i="${i}">${A.icon('video', 15)}<span>${A.esc(short(u))}</span></button>
      <button class="ghost-ic" data-act="yt-del" data-i="${i}" aria-label="Xoá link">${A.icon('close', 13)}</button></div>`).join('')
    || '<small>Chưa có link nào. Dán một link YouTube ở trên để bắt đầu.</small>';

  A.floatDefs.mymusic = { pos: 'left2', keep: true, onClose: () => { cur = null; }, html: () => `
    <button class="ghost-ic x2" data-act="yt-mini" aria-label="Thu nhỏ" title="Thu nhỏ, nhạc vẫn phát">${A.icon('minus', 16)}</button>
    <h3>Nhạc của tôi</h3>
    <div class="ybody">
      <form class="field" id="yt-form">${A.icon('link', 16)}<input id="yt-url" placeholder="Dán link YouTube…" autocomplete="off" aria-label="Link YouTube"><button class="btn sm">Phát</button></form>
      <div id="yt-frame">${cur ? frame(cur) : ''}</div>
      <div class="eyebrow">Đã lưu</div><div id="yt-list">${listHtml()}</div>
      <small>Nhận link video hoặc playlist. Thu nhỏ bảng thì nhạc vẫn phát; đóng bảng là tắt nhạc.</small>
    </div>` };

  function play(url) {
    if (!parse(url)) return A.toast('Link này không phải link YouTube. Thử dán lại nhé.');
    cur = url;
    A.store.set('yt', [url, ...saved().filter(u => u !== url)].slice(0, 8));
    A.music.audio.pause(); // tránh hai nguồn nhạc phát chồng nhau
    document.getElementById('yt-frame').innerHTML = frame(url);
    document.getElementById('yt-list').innerHTML = listHtml();
  }

  document.addEventListener('submit', e => {
    if (e.target.id !== 'yt-form') return;
    e.preventDefault();
    const inp = document.getElementById('yt-url');
    if (inp.value.trim()) { play(inp.value.trim()); inp.value = ''; }
  });
  A.acts['yt-open'] = el => play(saved()[+el.dataset.i]);
  A.acts['yt-del'] = el => { A.store.set('yt', saved().filter((_, i) => i !== +el.dataset.i)); document.getElementById('yt-list').innerHTML = listHtml(); };
  A.acts['yt-mini'] = el => el.closest('.float').classList.toggle('mini');
  A.ytParse = parse; // để kiểm thử
})();
