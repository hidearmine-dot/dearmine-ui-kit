/* Màn: Góc chữa lành — thở theo nhịp, hũ lời nhắn, ghi cảm xúc, 3 điều biết ơn */
(() => {
  const moods = [['Mệt', '#8fa3b8'], ['Hơi căng', '#c9a27e'], ['Bình thường', '#b9b3a6'], ['Ổn', '#a3cba6'], ['Rất vui', '#f3b56c']];
  /* Nhịp thở 4-7-8: hít 4 giây, giữ 7 giây, thở ra 8 giây */
  const phases = [['Hít vào', 4, 1], ['Giữ lại', 7, 1], ['Thở ra', 8, 0.55]];
  let timer = null, rounds = A.store.get('breaths', 0);

  function stop() { clearTimeout(timer); timer = null; }
  function breathe(i) {
    const orb = document.getElementById('orb'); if (!orb) return stop();
    const [name, sec, scale] = phases[i];
    orb.style.transitionDuration = sec + 's'; orb.style.transform = `scale(${scale})`;
    document.getElementById('orb-t').textContent = name;
    document.getElementById('orb-s').textContent = sec + ' giây';
    timer = setTimeout(() => {
      if (i === 2) { rounds++; A.store.set('breaths', rounds); const r = document.getElementById('rounds'); if (r) r.textContent = rounds; }
      breathe((i + 1) % 3);
    }, sec * 1000);
  }

  A.screens.heal = {
    render() {
      const mood = A.store.get('mood', -1), g = A.store.get('thanks', ['', '', '']);
      return `<div class="heal rise">
        <section class="glass tile breath">
          <div class="eyebrow">Thở 4 · 7 · 8</div>
          <div class="orb-wrap"><div class="orb" id="orb"></div><div class="orb-txt"><b id="orb-t">Sẵn sàng</b><small id="orb-s">bấm để bắt đầu</small></div></div>
          <div class="row"><button class="btn" data-act="breath">Bắt đầu thở</button><small>Đã thở <b id="rounds">${rounds}</b> vòng</small></div>
        </section>
        <section class="glass tile jarc">
          <div class="eyebrow">Hũ lời nhắn</div>
          <div class="jarbox"><div class="lid"></div><div class="glassjar">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i style="--r:${(i * 47) % 60 - 30}deg;--x:${12 + (i * 29) % 62}%;--y:${18 + (i * 37) % 58}%;--c:${['#f3b56c', '#e99c8c', '#a3cba6', '#f7efe4'][i % 4]}"></i>`).join('')}</div></div>
          <p class="card" id="card">Bấm để rút một lời nhắn cho mình.</p>
          <button class="btn line" data-act="draw">Rút một thẻ</button>
        </section>
        <section class="glass tile">
          <h3>Hôm nay bạn thấy thế nào?</h3>
          <div class="moodrow">${moods.map(([n, c], i) => `<button class="${i === mood ? 'on' : ''}" data-act="feel" data-i="${i}" style="--c:${c}"><i></i>${n}</button>`).join('')}</div>
          <small id="feel-t">${mood < 0 ? 'Chỉ mình bạn thấy điều này.' : 'Đã ghi lại. Cảm ơn bạn đã thành thật với mình.'}</small>
        </section>
        <section class="glass tile">
          <h3>Ba điều nhỏ đáng biết ơn</h3>
          ${[0, 1, 2].map(i => `<label class="field thx"><span>${i + 1}</span><input data-thx="${i}" value="${A.esc(g[i])}" placeholder="${['Một ly cà phê ngon…', 'Một người đã giúp mình…', 'Một việc mình làm xong…'][i]}"></label>`).join('')}
        </section>
      </div>`;
    },
    mount() {
      stop();
      document.querySelectorAll('[data-thx]').forEach(inp => inp.addEventListener('input', () =>
        A.store.set('thanks', [...document.querySelectorAll('[data-thx]')].map(x => x.value))));
    },
  };

  A.acts.breath = el => {
    if (timer) { stop(); el.textContent = 'Bắt đầu thở'; const o = document.getElementById('orb'); o.style.transitionDuration = '1s'; o.style.transform = 'scale(.55)'; document.getElementById('orb-t').textContent = 'Nghỉ'; document.getElementById('orb-s').textContent = ''; }
    else { el.textContent = 'Dừng lại'; breathe(0); }
  };
  A.acts.draw = () => {
    const c = document.getElementById('card');
    c.classList.remove('flip'); void c.offsetWidth;
    c.textContent = '“' + A.quotes[Math.floor(Math.random() * A.quotes.length)] + '”'; c.classList.add('flip');
  };
  A.acts.feel = el => {
    A.store.set('mood', +el.dataset.i);
    el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el));
    document.getElementById('feel-t').textContent = +el.dataset.i < 2 ? 'Mệt thì nghỉ một chút nhé. Thử thở vài vòng xem sao.' : 'Đã ghi lại. Cảm ơn bạn đã thành thật với mình.';
  };
  window.addEventListener('hashchange', stop);
})();
