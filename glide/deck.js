// Interactive demo deck for the Glide page.
(() => {
  const deck = document.getElementById('deck');
  if (!deck) return;
  const slides = [...deck.querySelectorAll('.slide')];
  const dots = deck.querySelector('.dots');
  const prev = deck.querySelector('.prev'), next = deck.querySelector('.next');
  let cur = 0, mode = 'horizontal';
  // Focusing a field inside a slide that is still moving must not scroll the clipped deck.
  deck.addEventListener('scroll', () => { deck.scrollLeft = 0; deck.scrollTop = 0; });

  // ---- navigation and transitions (the same three Glide offers: horizontal, vertical, fade)
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `Slide ${i + 1}`);
    b.addEventListener('click', e => { e.stopPropagation(); go(i); });
    dots.append(b);
  });
  function place() {
    slides.forEach((s, i) => {
      const d = i - cur, on = d === 0;
      s.style.transform = mode === 'horizontal' ? `translateX(${d * 100}%)` : mode === 'vertical' ? `translateY(${d * 100}%)` : 'none';
      s.style.opacity = mode === 'fade' ? (on ? 1 : 0) : 1;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      s.inert = !on;
    });
    [...dots.children].forEach((b, i) => b.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    prev.disabled = cur === 0; next.disabled = cur === slides.length - 1;
    if (slides[cur].classList.contains('s2')) countUp(slides[cur]);
  }
  function go(i) { cur = Math.max(0, Math.min(slides.length - 1, i)); place(); }
  prev.addEventListener('click', e => { e.stopPropagation(); go(cur - 1); });
  next.addEventListener('click', e => { e.stopPropagation(); go(cur + 1); });
  deck.addEventListener('keydown', e => {
    if (e.target.closest('input')) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.target.closest('button'))) { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0); else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') toggleFullscreen();
  });
  let sx = 0, sy = 0, tracking = false;
  deck.addEventListener('pointerdown', e => { tracking = !e.target.closest('button,input'); sx = e.clientX; sy = e.clientY; });
  deck.addEventListener('pointerup', e => {
    if (!tracking) return; tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
    else if (mode === 'vertical' && Math.abs(dy) > 40) go(cur + (dy < 0 ? 1 : -1));
  });
  document.querySelectorAll('[data-transition]').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.transition;
    document.querySelectorAll('[data-transition]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    // Snap to the new layout first so slides do not fly in from a stale position.
    slides.forEach(s => { s.style.transition = 'none'; }); place(); void deck.offsetWidth; slides.forEach(s => { s.style.transition = ''; });
  }));
  function toggleFullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else deck.requestFullscreen?.(); }
  const fs = document.getElementById('deck-fullscreen');
  if (fs) { if (!deck.requestFullscreen) fs.hidden = true; else fs.addEventListener('click', toggleFullscreen); }

  // ---- slide 2: numbers count up when the slide appears
  let counted = false;
  function countUp(slide) {
    if (counted) return; counted = true;
    slide.querySelectorAll('.num').forEach(n => {
      const to = Number(n.dataset.to), suffix = n.dataset.suffix || '', t0 = performance.now(), ms = 1100;
      const tick = t => { const k = Math.min(1, (t - t0) / ms); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }

  // ---- slide 3: live poll with a few simulated voices so it feels alive
  const poll = deck.querySelector('.poll');
  const options = [['Faster search', 7], ['Calendar view', 4], ['Offline mode', 9], ['More exports', 3]];
  let mine = -1;
  const rows = options.map(([label], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt';
    b.innerHTML = '<i class="fill"></i><span class="lbl"></span><span class="pct"></span>';
    b.querySelector('.lbl').textContent = label;
    b.addEventListener('click', () => { if (mine >= 0) options[mine][1]--; if (mine === i) mine = -1; else { mine = i; options[i][1]++; } drawPoll(); });
    poll.append(b); return b;
  });
  const joined = [...deck.querySelectorAll('[data-joined]')];
  let people = 12;
  function drawPoll() {
    const total = options.reduce((a, o) => a + o[1], 0) || 1;
    rows.forEach((b, i) => {
      const p = Math.round(options[i][1] / total * 100);
      b.style.setProperty('--p', p + '%'); b.querySelector('.pct').textContent = `${options[i][1]} · ${p}%`;
      b.classList.toggle('mine', i === mine); b.setAttribute('aria-pressed', String(i === mine));
    });
  }
  drawPoll();
  setInterval(() => {
    if (!slides[2].classList.contains('is-active')) return;
    options[Math.floor(Math.random() * options.length)][1]++; drawPoll();
    if (Math.random() < .5) { people++; joined.forEach(j => { j.textContent = people; }); }
  }, 2200);

  // ---- slide 4: word cloud, tap a word to agree or add your own
  const words = new Map([['Shipped', 5], ['Focus', 4], ['Busy', 3], ['Smooth', 2], ['Calm', 1], ['Learning', 2]]);
  const cloud = deck.querySelector('.cloud'), form = deck.querySelector('.addword');
  const palette = ['#6ee7d8', '#ffd166', '#ff8fab', '#a5b4fc', '#86efac', '#fdba74'];
  function drawCloud() {
    cloud.replaceChildren(...[...words].map(([w, n], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = w; b.title = `${n} ${n === 1 ? 'vote' : 'votes'}`;
      b.style.color = palette[i % palette.length];
      b.style.fontSize = `max(${12 + Math.min(n, 9) * 2}px, ${2 + Math.min(n, 9) * .85}cqw)`;
      b.addEventListener('click', () => { words.set(w, n + 1); drawCloud(); });
      return b;
    }));
  }
  drawCloud();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = form.querySelector('input'), w = input.value.trim().slice(0, 18);
    if (!w) return;
    const key = [...words.keys()].find(k => k.toLowerCase() === w.toLowerCase()) || (w[0].toUpperCase() + w.slice(1));
    words.set(key, (words.get(key) || 0) + 1); input.value = ''; drawCloud();
  });

  place();
})();
