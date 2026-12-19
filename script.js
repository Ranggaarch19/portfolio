const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const press = (group, on) => group.forEach(b => b.setAttribute('aria-pressed', b === on));

// Hero: drag the posts around
{
  let z = 1;
  $$('.desk img').forEach(img => {
    let sx, sy, x = 0, y = 0;
    img.addEventListener('pointerdown', e => {
      img.setPointerCapture(e.pointerId);
      img.style.zIndex = ++z;
      sx = e.clientX - x;
      sy = e.clientY - y;
    });
    img.addEventListener('pointermove', e => {
      if (!img.hasPointerCapture(e.pointerId)) return;
      x = e.clientX - sx;
      y = e.clientY - sy;
      img.style.translate = `${x}px ${y}px`;
    });
  });
}

// Soonie: pick a scent, spray the section
{
  const box = $('.soonie'), cv = $('.mist'), ctx = cv.getContext('2d');
  const notes = {
    clear: 'Unscented, for keeping it simple.',
    bloom: 'A soft, sweet floral.',
    ocean: 'Fresh and tropical.',
    blush: 'A clean, soft powder scent.'
  };
  let drops = [], running = false;
  const frame = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    drops = drops.filter(d => (d.life -= .014) > 0);
    for (const d of drops) {
      d.x += d.vx; d.y += d.vy;
      d.vx *= .97; d.vy = d.vy * .97 + .02;
      ctx.globalAlpha = d.life * .55;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (1.6 - d.life), 0, 7);
      ctx.fill();
    }
    running = drops.length > 0;
    if (running) requestAnimationFrame(frame);
  };
  const buttons = $$('.scents button');
  buttons.forEach(b => b.addEventListener('click', () => {
    box.dataset.scent = b.dataset.scent;
    press(buttons, b);
    $('#scent-note').textContent = notes[b.dataset.scent];
    if (calm) return;
    const r = box.getBoundingClientRect(), o = b.getBoundingClientRect();
    cv.width = r.width;
    cv.height = r.height;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 170; i++) {
      const a = -.45 + (Math.random() - .5) * .9, v = 3 + Math.random() * 17;
      drops.push({ x: o.right - r.left, y: o.top - r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1 + Math.random() * 6, life: .6 + Math.random() * .4 });
    }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }));
  if (!calm) box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    box.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    box.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
}

// Poy's Kitchen: story viewer
{
  const A = 'assets/poys/', STILL = 4500;
  const items = [
    { label: 'Story', img: 'story-curtain', alt: 'Story: a curtain opening on a tray of mentai rice' },
    { label: 'Reel', vid: 'reel-bad-mood', alt: 'Reel: a bad mood, solved by ordering online' },
    { label: 'Story', img: 'story-salmon-beef', alt: 'Story: salmon versus beef' },
    { label: 'Story', vid: 'story-notif', alt: 'Story: phone notifications about a Poy’s promo' },
    { label: 'Event recap', vid: 'reel-knockout', alt: 'Reel: the Poy’s booth at Superstar Knockout' }
  ];
  const phone = $('.phone'), screen = $('.screen'), bars = $('.bars'), sound = $('.sound');
  bars.innerHTML = items.map(() => '<i></i>').join('');
  let i = 0, muted = true, media, last = 0, elapsed = 0, visible = true;
  const show = n => {
    i = (n + items.length) % items.length;
    const it = items[i];
    media = document.createElement(it.vid ? 'video' : 'img');
    if (it.vid) {
      Object.assign(media, { src: `${A}${it.vid}.mp4`, poster: `${A}${it.vid}.webp`, muted, playsInline: true });
      media.setAttribute('aria-label', it.alt);
      media.play().catch(() => {});
    } else Object.assign(media, { src: `${A}${it.img}.webp`, alt: it.alt });
    screen.replaceChildren(media);
    $('#story-label').textContent = it.label;
    sound.hidden = !it.vid;
    elapsed = 0;
  };
  const tick = now => {
    if (visible) elapsed += Math.min(now - last, 100);
    last = now;
    const p = media.tagName === 'VIDEO' ? (media.ended ? 1 : media.currentTime / media.duration || 0) : elapsed / STILL;
    $$('i', bars).forEach((b, n) => b.style.setProperty('--p', n < i ? 1 : n > i ? 0 : Math.min(p, 1)));
    if (p >= 1) show(i + 1);
    requestAnimationFrame(tick);
  };
  const open = () => {
    if (phone.classList.contains('on')) return false;
    phone.classList.add('on');
    show(0);
    requestAnimationFrame(tick);
    return true;
  };
  $('.play').addEventListener('click', () => { open(); $('.next', phone).focus({ preventScroll: true }); });
  $('.next', phone).addEventListener('click', () => open() || show(i + 1));
  $('.prev', phone).addEventListener('click', () => open() || show(i - 1));
  sound.addEventListener('click', () => {
    media.muted = muted = !muted;
    sound.textContent = muted ? 'Sound on' : 'Sound off';
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (media?.tagName === 'VIDEO') visible ? media.play().catch(() => {}) : media.pause();
  }, { threshold: .2 }).observe(phone);
}

// Nusakita: the coffee quiz
$$('.quiz button').forEach((b, _, all) => b.addEventListener('click', () => {
  const right = 'right' in b.dataset;
  b.classList.add(right ? 'ok' : 'no');
  if (right) all.forEach(o => { o.disabled = o !== b; });
  $('#quiz-note').textContent = right ? 'Correct. Brazil is the world’s largest coffee producer.' : `Not ${b.textContent}. Try again.`;
}));

// BSI: read a comic panel by panel. Each panel is [x, y, width, height, summary] on the 1600 x 990 page.
{
  const W = 1600, H = 990;
  const comics = [
    { src: 'comic-safe-transfer', alt: 'Comic: a bank agent checks a customer’s ID before making a transfer', panels: [
      [0, 150, 585, 400, 'A regular customer asks the agent to send 20 million rupiah, urgently.'],
      [500, 150, 560, 420, 'The agent asks for his ID first, even though they know each other.'],
      [930, 150, 640, 400, 'He also confirms what the money is for and where it came from.'],
      [120, 535, 680, 390, 'The answers are clear, and he explains that the questions help stop fraud.'],
      [800, 535, 680, 390, 'The transfer goes through, and everyone can relax.']] },
    { src: 'comic-byond', alt: 'Comic: a customer learns to buy gold in instalments in the BYOND app', panels: [
      [50, 125, 760, 450, 'A customer wants to invest in gold but is short on cash. Staff suggest gold instalments in the BYOND app.'],
      [790, 125, 730, 450, 'No stack of paperwork: an ID already registered with the bank is enough.'],
      [120, 540, 690, 440, 'He enters the weight and the term, and the app works out the instalments.'],
      [790, 520, 790, 460, 'Approved, and the gold shows up in his portfolio.']] }
  ];
  const img = $('.stage img'), text = $('.reader-foot p'), back = $('.back'), next = $('.forward'), tabs = $$('[data-comic]');
  let c = 0, p = 0;
  const clamp = (v, half, max) => Math.max(half, Math.min(max - half, v));
  const draw = () => {
    const { panels } = comics[c];
    back.disabled = p === 0;
    next.textContent = p === panels.length ? 'Start again' : 'Next panel';
    if (!p) {
      img.style.transform = 'none';
      text.textContent = 'The whole page. Read it panel by panel, with an English summary.';
      return;
    }
    const [x, y, w, h, t] = panels[p - 1];
    const s = Math.min(W / w, H / h), hw = W / 2 / s, hh = H / 2 / s;
    const left = clamp(x + w / 2, hw, W) - hw, top = clamp(y + h / 2, hh, H) - hh;
    img.style.transform = `scale(${s}) translate(${-left / W * 100}%, ${-top / H * 100}%)`;
    text.textContent = `${p} of ${panels.length}: ${t}`;
  };
  next.addEventListener('click', () => { p = p === comics[c].panels.length ? 0 : p + 1; draw(); });
  back.addEventListener('click', () => { p--; draw(); });
  tabs.forEach(b => b.addEventListener('click', () => {
    c = +b.dataset.comic;
    p = 0;
    press(tabs, b);
    img.src = `assets/bsi/${comics[c].src}.webp`;
    img.alt = comics[c].alt;
    draw();
  }));
}

// Sautma: meet the cookies
$$('.hotspots button').forEach((b, _, all) => {
  b.setAttribute('aria-pressed', false);
  b.addEventListener('click', () => {
    press(all, b);
    $('.hotspots p').textContent = `${b.textContent}: ${b.dataset.text}`;
  });
});

// ½ Porsi: tenant stalls and portion slider
$('.stalls').innerHTML = Array.from({ length: 16 }, (_, n) => `<i${n > 12 ? ' class="off"' : ''}></i>`).join('');
$('#portion').addEventListener('input', e => {
  const v = +e.target.value;
  $('.plate span').style.setProperty('--v', v / 100);
  $('.plate-box output').textContent = v > 60 ? 'A full plate. Whatever you can’t finish becomes waste.'
    : v >= 40 ? 'Half a portion is enough too. #SetengahPorsiJugaCukup'
    : 'A small start. You can always come back for more.';
});

// Dsmn.jkt: one square per unit
$('.units').innerHTML = Array.from({ length: 250 }, (_, n) => `<i${n < 195 ? ' class="sold"' : ''}></i>`).join('');
