/* Tiện ích nổi dùng chung: lưu trữ, thông báo, đồng hồ tập trung, trộn tiếng, chọn cảnh, ghi chú, thanh nhạc */
window.A = window.A || {};
A.acts = {};     // hành động theo data-act
A.screens = {};  // các màn theo hash

A.store = {
  get(k, d) { try { const v = localStorage.getItem('dm-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dm-' + k, JSON.stringify(v)); } catch (e) { /* không lưu được — mockup vẫn chạy */ } },
};

/* Chữ người dùng gõ phải qua esc trước khi ghép vào HTML */
A.esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

A.toast = msg => {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(A._toast); A._toast = setTimeout(() => t.classList.remove('show'), 2200);
};

/* ---------- Đồng hồ tập trung (Pomodoro) ---------- */
A.timer = { left: 1500, total: 1500, mode: 'focus', run: false, rounds: 0 };
A.fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
A.timerPaint = () => {
  const T = A.timer;
  document.querySelectorAll('[data-timer]').forEach(e => e.textContent = A.fmt(T.left));
  document.querySelectorAll('[data-timer-mode]').forEach(e => e.textContent = T.mode === 'focus' ? 'TẬP TRUNG' : 'NGHỈ NGƠI');
  document.querySelectorAll('[data-act="timer-toggle"]').forEach(e => e.innerHTML = A.icon(T.run ? 'pause' : 'play', 16));
  document.querySelectorAll('[data-timer-ring]').forEach(e => e.style.setProperty('--p', 1 - T.left / T.total));
};
setInterval(() => {
  const T = A.timer;
  if (!T.run) return;
  if (--T.left <= 0) {
    if (T.mode === 'focus') { T.rounds++; A.toast('Xong một phiên tập trung. Nghỉ 5 phút nhé.'); }
    else A.toast('Hết giờ nghỉ. Mình học tiếp nào.');
    T.mode = T.mode === 'focus' ? 'break' : 'focus';
    T.left = T.total = T.mode === 'focus' ? 1500 : 300; T.run = false;
  }
  A.timerPaint();
}, 1000);
A.acts['timer-toggle'] = () => { A.timer.run = !A.timer.run; A.timerPaint(); };
A.acts['timer-reset'] = () => { Object.assign(A.timer, { left: A.timer.total, run: false }); A.timerPaint(); };
A.acts['timer-show'] = () => { const p = document.getElementById('timer-pill'); p.hidden = !p.hidden; A.timerPaint(); };
A.acts['timer-hide'] = () => { document.getElementById('timer-pill').hidden = true; };

/* ---------- Trộn tiếng nền (WebAudio, không cần file nhạc) ---------- */
(() => {
  let ctx; const gains = {};
  function boot() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.sounds.filter(s => s.f).forEach(s => {
      const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(), out = ctx.createGain();
      src.buffer = buf; src.loop = true; flt.type = s.f[0]; flt.frequency.value = s.f[1]; g.gain.value = 0;
      src.connect(flt).connect(g).connect(out).connect(ctx.destination); src.start();
      if (s.lfo) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = s.lfo; og.gain.value = 0.45; out.gain.value = 0.55; o.connect(og).connect(out.gain); o.start(); }
      gains[s.id] = g;
    });
  }
  A.levels = {};
  A.setSound = (id, v) => {
    try { boot(); if (ctx.state === 'suspended') ctx.resume(); if (gains[id]) gains[id].gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.15); A.levels[id] = v; }
    catch (e) { A.toast('Trình duyệt này không phát được tiếng nền.'); }
  };
})();

/* ---------- Bảng nổi ---------- */
/* Mỗi bảng: pos (vị trí), html(); tuỳ chọn keep (bấm dock lần nữa thì thu nhỏ chứ không đóng), onClose() */
const floatDefs = A.floatDefs = {
  scene: { pos: 'left', html: () => `<h3>Cảnh nền</h3>` + [...A.moods, { id: 'draw', n: 'Tranh vẽ' }].map(m =>
    `<div class="eyebrow">${m.n}</div><div class="scene-grid">${A.scenes.filter(s => s.mood === m.id).map(s =>
      `<button class="scene-opt ${s.id === A.sceneId ? 'on' : ''}" data-act="pick-scene" data-id="${s.id}">${s.photo ? `<img loading="lazy" alt="" src="${A.photoUrl(s, 400)}">` : A.sceneSvg(s)}<span>${s.name}</span></button>`).join('')}</div>`).join('') +
    `<small>Ảnh từ Unsplash, có ghi tên tác giả ở góc màn hình.</small>` },
  mixer: { pos: 'right', html: () => `<h3>Âm thanh</h3><div class="eyebrow" style="margin-bottom:8px">Tâm trạng</div>
    <div class="moods">${A.moods.map(m => `<button class="chip ${m.id === A.music.mood ? 'on' : ''}" data-act="mood" data-id="${m.id}" title="${m.hint}">${m.n}</button>`).join('')}</div>
    <label class="vol"><span>Âm lượng nhạc</span><input type="range" min="0" max="1" step="0.05" value="${A.music.vol}" data-vol></label>
    <div class="eyebrow" style="margin-bottom:4px">Tiếng nền</div>` + A.sounds.map(s =>
    `<label class="snd ${s.f ? '' : 'off'}"><span>${s.n}</span><input type="range" min="0" max="1" step="0.05" value="${A.levels[s.id] || 0}" data-snd="${s.id}" ${s.f ? '' : 'disabled'}></label>`).join('') +
    `<small>Đổi tâm trạng sẽ đổi cả nhạc lẫn cảnh nền. Lo-fi: Pixabay. Jazz, Thư giãn: Kevin MacLeod (incompetech.com), CC BY 4.0.</small>` },
};
A.float = name => {
  const box = document.getElementById('floats'), old = box.querySelector(`[data-float="${name}"]`);
  if (old && floatDefs[name].keep) { old.classList.toggle('mini'); return; }
  if (old) { old.remove(); return; }
  const f = floatDefs[name];
  box.insertAdjacentHTML('beforeend', `<section class="float glass ${f.pos}" data-float="${name}"><button class="ghost-ic x" data-act="close-float" aria-label="Đóng">${A.icon('close', 16)}</button>${f.html()}</section>`);
};
A.acts.float = el => A.float(el.dataset.name);
A.acts['close-float'] = el => { const f = el.closest('.float'), d = floatDefs[f.dataset.float]; f.remove(); if (d && d.onClose) d.onClose(); };
A.acts['pick-scene'] = el => { A.setScene(el.dataset.id); document.querySelectorAll('.scene-opt').forEach(b => b.classList.toggle('on', b === el)); };
/* Đổi tâm trạng: đổi danh sách nhạc + chuyển sang một ảnh cùng nhóm */
A.acts.mood = el => {
  const M = A.music, wasPlaying = !M.audio.paused;
  M.mood = el.dataset.id; M.i = 0; A.store.set('mood-music', M.mood);
  el.parentNode.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === el));
  const pool = A.scenes.filter(s => s.mood === M.mood);
  A.setScene(pool[Math.floor(Math.random() * pool.length)].id);
  A.loadTrack(wasPlaying);
};

document.addEventListener('input', e => {
  const t = e.target;
  if ('vol' in t.dataset) { A.music.vol = A.music.audio.volume = +t.value; A.store.set('vol', A.music.vol); }
  if (t.dataset.snd) A.setSound(t.dataset.snd, +t.value);
  if (t.dataset.note) A.store.set('note-' + t.dataset.note, t.value);
});

/* ---------- Thanh nhạc: phát nhạc thật theo tâm trạng ---------- */
A.music = { mood: A.store.get('mood-music', 'lofi'), i: 0, vol: A.store.get('vol', 0.6), audio: new Audio() };
(() => {
  const M = A.music, au = M.audio, list = () => (A.moods.find(m => m.id === M.mood) || A.moods[0]);
  au.preload = 'none'; au.volume = M.vol;

  A.loadTrack = autoplay => {
    au.src = A.trackInfo(list().tracks[M.i], list().id).src;
    if (autoplay) au.play().catch(() => A.toast('Chưa phát được nhạc — kiểm tra mạng rồi bấm phát lại nhé.'));
    A.paintPlayer();
  };
  A.paintPlayer = () => {
    const p = document.getElementById('player'), m = list(), tr = A.trackInfo(m.tracks[M.i], m.id);
    p.classList.toggle('playing', !au.paused);
    p.innerHTML = `<button class="round" data-act="play" aria-label="Phát / dừng">${A.icon(au.paused ? 'play' : 'pause', 16)}</button>
      <button class="ghost-ic" data-act="track" data-d="-1" aria-label="Bài trước">${A.icon('prev', 16)}</button>
      <button class="ghost-ic" data-act="track" data-d="1" aria-label="Bài sau">${A.icon('next', 16)}</button>
      <div class="t"><b>${tr.t}</b><small>${m.n} · ${tr.by}</small></div>
      <div class="eq"><i></i><i></i><i></i></div><div class="bar line"><i id="seek" style="width:0%"></i></div>`;
  };
  A.acts.play = () => {
    if (!au.src) return A.loadTrack(true);
    if (au.paused) au.play().catch(() => A.toast('Chưa phát được nhạc — kiểm tra mạng rồi bấm phát lại nhé.')); else au.pause();
  };
  A.acts.track = el => { const n = list().tracks.length; M.i = (M.i + +el.dataset.d + n) % n; A.loadTrack(!au.paused || !au.src); };

  au.addEventListener('play', A.paintPlayer); au.addEventListener('pause', A.paintPlayer);
  au.addEventListener('ended', () => A.acts.track({ dataset: { d: 1 } }));
  au.addEventListener('error', () => { if (au.src) A.toast('Bài này không tải được. Thử bài khác nhé.'); });
  au.addEventListener('timeupdate', () => { const s = document.getElementById('seek'); if (s && au.duration) s.style.width = (au.currentTime / au.duration * 100) + '%'; });
})();
