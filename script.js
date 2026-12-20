const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const press = (group, on) => group.forEach(b => b.setAttribute('aria-pressed', b === on));
const isLive = el => el.classList.contains('live');

// Motion runs only in the sections on screen. "seen" starts one-time entrances.
{
  const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)), { rootMargin: '80px' });
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.live-zone').forEach(el => { live.observe(el); seen.observe(el); });
}

// Depth: layers follow the pointer
if (!calm) $$('.cover, .profile, .soonie, .nusakita').forEach(box => box.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const r = box.getBoundingClientRect();
  box.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
  box.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
}));

$('.like').addEventListener('click', e => {
  const b = e.currentTarget;
  b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
});

// Profile: the portrait leans out of the camera
{
  const box = $('.selfie'), looks = $$('.modes button');
  let timer;
  const shoot = () => {
    clearTimeout(timer);
    box.classList.remove('out', 'snap');
    timer = setTimeout(() => box.classList.add('out', 'snap'), calm ? 0 : 450);
  };
  box.classList.add('mono');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { shoot(); o.disconnect(); } }, { threshold: .35 }).observe(box);
  $('.shutter').addEventListener('click', shoot);
  looks.forEach(b => b.addEventListener('click', () => {
    press(looks, b);
    box.classList.toggle('mono', b.dataset.look === 'mono');
  }));
  const keys = $$('.keys button');
  keys.forEach(b => b.addEventListener('click', () => { press(keys, b); $('.tool').textContent = b.dataset.tool; }));
}

// Dividers: roll through the roles, with the counter staying beside the text
$$('.divider').forEach(d => {
  const reel = $('.reel', d), roles = [...reel.children], flip = $('.flip', d), asa = $('.asa', d), pill = $('.jobs-pill', d);
  let i = 0;
  const place = () => {
    const beside = flip.offsetLeft > asa.offsetLeft + asa.offsetWidth - 1;
    flip.style.setProperty('--near', beside ? asa.offsetWidth - Math.max(roles[i].offsetWidth, pill.offsetWidth) : 0);
  };
  place();
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
  if (roles.length < 2 || calm) return;
  setInterval(() => {
    if (!isLive(d)) return;
    const before = roles[i].offsetWidth;
    i = (i + 1) % roles.length;
    const roll = () => reel.style.setProperty('--i', i);
    // Longer text waits for the counter to move away; shorter text rolls in before the counter returns
    if (roles[i].offsetWidth > before) { place(); setTimeout(roll, 420); } else { roll(); setTimeout(place, 420); }
  }, 3000);
});

// Dividers: the project number counts down on a split-flap display
$$('.flip').forEach(box => {
  const to = +box.dataset.to, from = to + 14;
  box.innerHTML = '<b></b><b></b>';
  const cards = $$('b', box);
  cards.forEach(c => { c.innerHTML = '<s class="u"></s><s class="d"></s><s class="fu"></s><s class="fd"></s>'; });
  const put = (c, n, t) => {
    const old = c.dataset.n;
    if (old === n) return;
    const [u, d, fu, fd] = c.children;
    c.dataset.n = u.textContent = fd.textContent = n;
    d.textContent = fu.textContent = t ? old : n;
    c.classList.remove('go');
    if (!t) return;
    c.style.setProperty('--t', `${t}ms`);
    void c.offsetWidth;
    c.classList.add('go');
  };
  const show = (n, t) => [...String(n).padStart(2, '0')].forEach((x, k) => put(cards[k], x, t));
  let timer, again;
  const count = n => {
    const left = n - to, t = 110 + 380 * (1 - left / 14) ** 3;
    show(n, t);
    if (left) timer = setTimeout(count, t + 25, n - 1);
    else again = setTimeout(start, 9000);
  };
  const start = () => { clearTimeout(timer); clearTimeout(again); show(from, 0); timer = setTimeout(count, 350, from - 1); };
  show(to, 0);
  if (calm) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) return start();
    clearTimeout(timer); clearTimeout(again); show(to, 0);
  }, { threshold: .4 }).observe(box);
});

// Soonie: pick a bottle, spray the room
{
  const box = $('#soonie'), kol = $('.kol'), cv = $('.mist'), ctx = cv.getContext('2d');
  const notes = {
    clear: 'Unscented, for keeping it simple.',
    bloom: 'A soft, sweet floral.',
    ocean: 'Fresh and tropical.',
    blush: 'A clean, soft powder scent.'
  };
  let drops = [], running = false;
  const frame = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    drops = drops.filter(d => (d.life -= .013) > 0);
    for (const d of drops) {
      d.x += d.vx; d.y += d.vy;
      d.vx *= .97; d.vy = d.vy * .97 + .02;
      ctx.globalAlpha = d.life * .6;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (1.6 - d.life), 0, 7);
      ctx.fill();
    }
    running = drops.length > 0;
    if (running) requestAnimationFrame(frame);
  };
  const buttons = $$('.shelf button');
  buttons.forEach(b => b.addEventListener('click', () => {
    box.dataset.scent = kol.dataset.scent = b.dataset.scent;
    press(buttons, b);
    $('#scent-note').textContent = notes[b.dataset.scent];
    if (calm) return;
    const r = box.getBoundingClientRect(), o = $('img', b).getBoundingClientRect();
    cv.width = r.width;
    cv.height = r.height;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 200; i++) {
      const a = -.35 + (Math.random() - .5) * .9, v = 3 + Math.random() * 20;
      drops.push({ x: o.left + o.width * .6 - r.left, y: o.top + 8 - r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1 + Math.random() * 6, life: .6 + Math.random() * .4 });
    }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }));
}

// Soonie: carousel of the most viewed launch videos
{
  const videos = [
    ['208k', 208.5, '4 Nov 2025', '7568872182714010888', 'Creator in yellow holding a Soonie box'],
    ['70k', 70.7, '18 Oct 2025', '7562449925217455368', 'Night routine with the body serum'],
    ['54k', 54.2, '5 Nov 2025', '7569171752400604437', 'Creator talking to camera about the serum'],
    ['48k', 48.9, '2 Nov 2025', '7568126814275636488', 'Soonie shipping box filled with products'],
    ['45k', 45.4, '12 Nov 2025', '7571677425310911765', 'Creator holding two Soonie boxes']
  ];
  const room = $('.kol'), box = $('.reelbox'), out = $('#kviews'), n = videos.length;
  const icon = id => `<svg viewBox="0 0 24 24"><use href="#${id}"/></svg>`;
  $('.frames').innerHTML = videos.map(([f, , , , alt]) => `<div class="frame"><img src="assets/soonie/${f}.webp" alt="${alt}"><p><b>Soonie.id</b><br>#MySoonieRitual</p><div class="rail" aria-hidden="true">${icon('heart')}${icon('chat')}${icon('save')}${icon('send')}</div></div>`).join('');
  const frames = $$('.frame');
  let i = 0, raf, hold = false;
  const go = k => {
    i = (k + n) % n;
    frames.forEach((f, j) => { f.dataset.p = (j - i + n) % n; f.setAttribute('aria-hidden', j !== i); });
    const [, v, date, id] = videos[i];
    $('#kdate').textContent = `views, posted ${date}`;
    $('#klink').href = `https://www.tiktok.com/@soonieofficial/video/${id}`;
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const step = t => {
      const p = calm ? 1 : Math.min(1, (t - t0) / 700);
      out.textContent = `${(v * (1 - (1 - p) ** 3)).toFixed(1)}K`;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const turn = d => { hold = true; go(i + d); };
  $('.knext').addEventListener('click', () => turn(1));
  $('.kprev').addEventListener('click', () => turn(-1));
  let sx = null;
  box.addEventListener('pointerdown', e => { sx = e.clientX; });
  box.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 40) turn(e.clientX < sx ? 1 : -1); sx = null; });
  go(0);
  if (!calm) setInterval(() => { if (!hold && isLive(room)) go(i + 1); }, 4200);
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
  const img = $('.page img'), text = $('.gist'), back = $('.back'), next = $('.forward'), tabs = $$('[data-comic]');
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

// BSI: deal the infographic posters
{
  const room = $('.info'), cards = $$('.poster'), n = cards.length;
  let i = 0, hold = false;
  const deal = () => cards.forEach((c, j) => { c.dataset.p = (j - i + n) % n; });
  const next = () => { i = (i + 1) % n; deal(); };
  deal();
  $('.deal').addEventListener('click', () => { hold = true; next(); });
  if (!calm) setInterval(() => { if (!hold && isLive(room)) next(); }, 3600);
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
$('.stalls').innerHTML = Array.from({ length: 16 }, (_, n) => `<i style="--n:${n}"${n > 12 ? ' class="off"' : ''}></i>`).join('');
$('#portion').addEventListener('input', e => {
  const v = +e.target.value;
  $('.plate span').style.setProperty('--v', v / 100);
  $('.plate-box output').textContent = v > 60 ? 'A full plate. Whatever you can’t finish becomes waste.'
    : v >= 40 ? 'Half a portion is enough too. #SetengahPorsiJugaCukup'
    : 'A small start. You can always come back for more.';
});

// Dsmn.jkt: one square per unit
$('.units').innerHTML = Array.from({ length: 250 }, (_, n) => `<i style="--n:${n}"${n < 195 ? ' class="sold"' : ''}></i>`).join('');
