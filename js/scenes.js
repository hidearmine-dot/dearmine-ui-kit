/* Cảnh nền: ảnh Unsplash (đã tải về máy) xếp theo tâm trạng (lofi / jazz / relax) + 4 tranh SVG tự vẽ làm dự phòng.
   Thêm ảnh: bỏ file vào mockup/images/scenes rồi thêm 1 dòng vào photos — photo là mã ảnh gốc trên Unsplash, by là tài khoản tác giả. */
window.A = window.A || {};
(() => {
  const photos = [
    ['desk-lamp', 'Bàn học đèn vàng', 'lofi', 'photo-1699430245381-ad5be3690d26', 'makitrenko'],
    ['blue-desk', 'Góc bàn đêm xanh', 'lofi', 'photo-1653324101493-254c64719ba9', 'paman0744'],
    ['rain-glass', 'Mưa trên kính', 'lofi', 'photo-1511634829096-045a111727eb', 'cg'],
    ['tokyo', 'Phố đêm Tokyo', 'lofi', 'photo-1571625109522-4327b4a10154', 'mattdreamsneon'],
    ['sax', 'Tiếng saxophone', 'jazz', 'photo-1415201364774-f6f0bb35f28f', 'jensth'],
    ['trumpet', 'Đêm nhạc trumpet', 'jazz', 'photo-1511192336575-5a79af67a629', 'chrisbair'],
    ['vinyl', 'Đĩa than', 'jazz', 'photo-1766353862468-42ba2cf4fe3e', 'chriscreations__'],
    ['cafe', 'Quán cà phê góc phố', 'jazz', 'photo-1688903581244-3a3f88a9e0b5', 'ayumikubo'],
    ['forest', 'Rừng sương', 'relax', 'photo-1448375240586-882707db888b', 'sebastian_unrau'],
    ['lake', 'Hồ sớm mai', 'relax', 'photo-1557316655-8715fdecd2d1', 'neilthomas'],
    ['ocean', 'Biển hoàng hôn', 'relax', 'photo-1503803548695-c2a7b4a5b875', 'sgabriel'],
    ['cloud-forest', 'Núi rừng trong mây', 'relax', 'photo-1511884642898-4c92249e20b6', 'pinewatt'],
  ].map(([id, name, mood, photo, by]) => ({ id, name, mood, photo, by }));
  /* Ảnh đã tải về mockup/images/scenes: <id>.jpg (2400px) và <id>-thumb.jpg (400px) */
  A.photoUrl = (sc, w) => `images/scenes/${sc.id}${w < 1000 ? '-thumb' : ''}.jpg`;

  const drawn = [
    { id: 'garden', name: 'Vườn đêm', sky: ['#081226', '#17335a', '#3f6f7e'], orb: [1180, 190, 80, '#ffe9b8'],
      hills: ['#1e4a60', '#163c49', '#0f2d33', '#081c20'], fx: 'fireflies', stars: 1, lamps: 1 },
    { id: 'rain', name: 'Chiều mưa', sky: ['#1f2533', '#3d4a5e', '#76828f'], orb: null,
      hills: ['#46566a', '#344252', '#242e3b', '#141a23'], fx: 'rain' },
    { id: 'sea', name: 'Biển hoàng hôn', sky: ['#251a47', '#a84a6b', '#f7b46c'], orb: [800, 500, 105, '#ffe0a6'],
      hills: ['#5b3462', '#3b2349'], fx: 'none', sea: 1, stars: 1 },
    { id: 'dawn', name: 'Núi sớm mai', sky: ['#e9b7a0', '#e2a39a', '#a9bdb3'], orb: [430, 250, 58, '#fff4da'],
      hills: ['#93b2a9', '#6f978d', '#4c796f', '#2f5a51', '#193a34'], fx: 'mist' },
  ];
  drawn.forEach(d => d.mood = 'draw');
  A.scenes = [...photos, ...drawn];

  const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
  const ridgeY = (x, seed, base, amp) =>
    base + amp * (Math.sin(x / 260 + seed) * 0.55 + Math.sin(x / 97 + seed * 2.3) * 0.25 + Math.sin(x / 41 + seed * 5.1) * 0.08);

  function ridge(seed, base, amp, fill) {
    let d = `M0 900 L0 ${ridgeY(0, seed, base, amp).toFixed(1)}`;
    for (let x = 20; x <= 1600; x += 20) d += ` L${x} ${ridgeY(x, seed, base, amp).toFixed(1)}`;
    return `<path d="${d} L1600 900Z" fill="${fill}"/>`;
  }

  function trees(seed, base, amp, fill, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = rnd(seed * 10 + i) * 1600, h = 50 + rnd(seed + i * 3) * 80, y = ridgeY(x, seed, base, amp) + 8;
      s += `<ellipse cx="${x.toFixed(0)}" cy="${(y - h / 2).toFixed(0)}" rx="${(8 + h / 9).toFixed(0)}" ry="${(h / 2).toFixed(0)}" fill="${fill}"/>`;
    }
    return s;
  }

  function lamps(seed, base, amp) {
    let s = '';
    for (let i = 0; i < 7; i++) {
      const x = 90 + i * 240 + rnd(i + 3) * 80, y = ridgeY(x, seed, base, amp) - 70 - rnd(i) * 50;
      s += `<rect x="${x - 2}" y="${y}" width="4" height="200" fill="#05100f"/>
        <circle cx="${x}" cy="${y}" r="46" fill="url(#lampGlow)" class="pulse" style="animation-delay:${(i * 0.7).toFixed(1)}s"/>
        <circle cx="${x}" cy="${y}" r="9" fill="#ffd27a"/>`;
    }
    return s;
  }

  A.sceneSvg = sc => {
    const n = sc.hills.length, [c1, c2, c3] = sc.sky, u = sc.id;
    const top = sc.sea ? 520 : 430, step = sc.sea ? 22 : (860 - top) / n;
    let body = '';
    sc.hills.forEach((fill, i) => {
      const base = top + i * step, amp = sc.sea ? 26 : 50 + i * 8, seed = i * 1.7 + u.length;
      body += ridge(seed, base, amp, fill);
      if (!sc.sea && i >= n - 2) body += trees(seed, base, amp, fill, 10 + i * 4);
      if (sc.lamps && i === n - 1) body += lamps(seed, base, amp);
    });
    const orb = sc.orb ? `<circle cx="${sc.orb[0]}" cy="${sc.orb[1]}" r="${sc.orb[2] * 3.2}" fill="url(#glow-${u})"/>
      <circle cx="${sc.orb[0]}" cy="${sc.orb[1]}" r="${sc.orb[2]}" fill="${sc.orb[3]}"/>` : '';
    const sea = sc.sea ? `<rect y="566" width="1600" height="334" fill="url(#sea-${u})"/>
      <ellipse cx="800" cy="720" rx="150" ry="170" fill="url(#glow-${u})" opacity=".55"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${620 - i * 22 + rnd(i) * 60}" y="${590 + i * 36}" width="${200 + i * 46}" height="3" rx="2" fill="#ffe0a6" opacity="${0.5 - i * 0.045}" class="shimmer" style="animation-delay:${i * 0.4}s"/>`).join('')}` : '';
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
        <radialGradient id="glow-${u}"><stop offset="0" stop-color="${sc.orb ? sc.orb[3] : '#fff'}" stop-opacity=".55"/><stop offset="1" stop-color="${sc.orb ? sc.orb[3] : '#fff'}" stop-opacity="0"/></radialGradient>
        <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffcf70" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient>
        <linearGradient id="sea-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8607a"/><stop offset=".35" stop-color="#5b3766"/><stop offset="1" stop-color="#1a1330"/></linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#sky-${u})"/>${orb}${body}${sea}</svg>`;
  };

  /* Hạt chuyển động phủ trên cảnh: sao, đom đóm, mưa, sương */
  function fxHtml(sc) {
    let s = '';
    if (sc.stars) for (let i = 0; i < 70; i++) s += `<i class="star" style="left:${(rnd(i) * 100).toFixed(1)}%;top:${(rnd(i + 99) * 48).toFixed(1)}%;animation-delay:${(rnd(i + 7) * 5).toFixed(1)}s"></i>`;
    if (sc.fx === 'fireflies') for (let i = 0; i < 20; i++) s += `<i class="fly" style="left:${(rnd(i + 31) * 100).toFixed(1)}%;top:${(52 + rnd(i + 5) * 44).toFixed(1)}%;animation-delay:${(rnd(i) * 8).toFixed(1)}s;animation-duration:${(7 + rnd(i + 2) * 8).toFixed(1)}s"></i>`;
    if (sc.fx === 'rain') for (let i = 0; i < 90; i++) s += `<i class="drop" style="left:${(rnd(i + 11) * 104).toFixed(1)}%;animation-delay:${(rnd(i) * 1.4).toFixed(2)}s;animation-duration:${(0.6 + rnd(i + 4) * 0.5).toFixed(2)}s"></i>`;
    if (sc.fx === 'mist') for (let i = 0; i < 3; i++) s += `<i class="mist" style="top:${46 + i * 13}%;animation-duration:${38 + i * 14}s"></i>`;
    return s;
  }

  A.setScene = id => {
    const sc = A.scenes.find(s => s.id === id) || A.scenes[0];
    const art = document.getElementById('scene-art'), fx = document.getElementById('scene-fx'), credit = document.getElementById('scene-credit');
    const draw = d => { art.innerHTML = A.sceneSvg(d); fx.innerHTML = fxHtml(d); credit.textContent = ''; };
    document.getElementById('scene').classList.toggle('photo', !!sc.photo);
    if (sc.photo) {
      const img = new Image();
      img.alt = ''; img.src = A.photoUrl(sc, 2400);
      img.onerror = () => { if (A.sceneId === sc.id) draw(drawn[0]); }; // thiếu file ảnh → dùng tranh vẽ
      art.innerHTML = ''; art.appendChild(img); fx.innerHTML = '';
      credit.innerHTML = `Ảnh: <a href="https://unsplash.com/@${sc.by}" target="_blank" rel="noopener">@${sc.by}</a> · Unsplash`;
    } else draw(sc);
    A.sceneId = sc.id;
    try { localStorage.setItem('dm-scene', sc.id); } catch (e) { /* trình duyệt chặn lưu — bỏ qua */ }
  };
})();
