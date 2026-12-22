// The Agents panel, acted out: one agent warms the look, a desktop agent adds whooshes
// from its own app, the agent moves the cuts onto the beat, and one undo takes
// that reply back. The wording is the panel's own.

const fig = document.getElementById('aiwin');
if (fig) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = fig.querySelector('.aww');
  const aw = fig.querySelector('.aw');
  const q = (s) => aw.querySelector(s);
  const log = q('#awlog'), typed = q('#awtext'), hint = q('#awhint'), send = q('#awsend');
  const ext = q('#awext'), extText = q('#awextt'), ptr = q('.aw-ptr'), after = q('.aw-after');
  const beats = q('.aw-beats'), lock = q('.aw-lock');
  const v1 = [...aw.querySelectorAll('.v1 .aw-clip')];
  const wh = [...aw.querySelectorAll('.a2 .aw-clip')];
  const sure = [...document.querySelectorAll('#sure li')];

  const CUTS = [0, 18, 43, 56, 86, 100];
  const BEAT = [0, 25, 37.5, 62.5, 81.25, 100];
  const ASK = ['Make the cuts faster and land them on the beat', 'Add captions for what is said', 'Give the whole video a warm film look', 'Add sounds to the cuts and movements'];

  // Sound, drawn once: a waveform that rises and falls like a mix.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  aw.querySelectorAll('.aw-wave').forEach((svg) => {
    const n = svg.closest('.a1') ? 160 : 14, w = n * 2, pts = [];
    for (let i = 0; i <= n; i++) {
      const env = svg.closest('.a1') ? 0.35 + 0.65 * Math.abs(Math.sin(i / 9) * Math.cos(i / 23)) : Math.sin((i / n) * Math.PI) ** 0.7;
      pts.push([i * 2, (0.08 + 0.92 * env * (0.25 + 0.75 * rnd() ** 1.4)) * 19]);
    }
    const top = pts.map(([x, y]) => `${x},${10 - y / 2}`), bottom = pts.reverse().map(([x, y]) => `${x},${10 + y / 2}`);
    svg.setAttribute('viewBox', `0 0 ${w} 20`);
    svg.innerHTML = `<polygon points="${top.concat(bottom).join(' ')}"/>`;
  });
  beats.innerHTML = Array.from({ length: 15 }, (_, i) => `<i style="left:${(i + 1) * 6.25}%;--i:${i}"></i>`).join('');

  const place = (cuts) => {
    v1.forEach((c, i) => { c.style.left = `${cuts[i]}%`; c.style.width = `calc(${cuts[i + 1] - cuts[i]}% - 1px)`; });
    wh.forEach((w, i) => { w.style.left = `${cuts[i + 1] - 2.7}%`; });
  };

  // Fit the drawing to the window it sits in.
  const fit = () => {
    const narrow = box.clientWidth < 500;
    aw.classList.toggle('narrow', narrow);
    const k = box.clientWidth / (narrow ? 400 : 560);
    aw.style.transform = `scale(${k})`;
    box.style.height = `${aw.offsetHeight * k}px`;
  };
  new ResizeObserver(fit).observe(box);

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const intro = () => {
    const i = el('div', 'aw-intro');
    i.append(el('h4', null, 'What should this video be?'), el('p', null, 'The AI edits on your timeline, so you can change anything it does.'));
    for (const s of ASK) i.append(el('div', 'aw-sug', s));
    log.replaceChildren(i);
  };
  const light = (k) => { const li = sure[k]; if (!li) return; li.classList.remove('lit'); void li.offsetWidth; li.classList.add('lit'); clearTimeout(li.t); li.t = setTimeout(() => li.classList.remove('lit'), 3000); };

  // Time passes only while the panel can be seen.
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }, { threshold: 0.3 }).observe(fig);
  const wait = (ms) => new Promise((done) => {
    let left = ms, last = performance.now();
    const f = (now) => { if (seen && !document.hidden) left -= Math.min(now - last, 100); last = now; left <= 0 ? done() : requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });

  const at = (e, dx = 0.5, dy = 0.5) => {
    let x = 0, y = 0;
    for (let n = e; n && n !== aw; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return [x + e.offsetWidth * dx, y + e.offsetHeight * dy];
  };
  const point = async (e, dx, dy) => { const [x, y] = at(e, dx, dy); ptr.style.opacity = 1; ptr.style.transform = `translate(${x - 2}px, ${y - 2}px)`; await wait(780); };
  const click = async () => { ptr.classList.add('down'); await wait(150); ptr.classList.remove('down'); };
  const away = () => { ptr.style.opacity = 0; };

  async function type(text) {
    hint.hidden = true;
    for (let i = 1; i <= text.length; i++) { typed.textContent = text.slice(0, i); await wait(text[i - 1] === ' ' ? 55 : 26); }
    await wait(300);
  }
  async function sent(text, pressed = true) {
    if (pressed) { send.classList.add('go'); await wait(160); send.classList.remove('go'); }
    typed.textContent = ''; hint.hidden = false;
    for (const c of log.children) c.classList.add('out');
    await wait(260);
    log.replaceChildren(el('div', 'aw-me', text));
    await wait(450);
  }
  // A reply: who, its work step by step, then what it says.
  async function reply(by, steps, words, during = {}) {
    if (by) { log.append(el('div', 'aw-by', by)); await wait(160); }
    const list = el('ul', 'aw-steps'); log.append(list);
    for (const [i, [s, ms]] of steps.entries()) {
      const li = el('li', null, s); list.append(li);
      await during[i]?.();
      await wait(ms); li.classList.add('done');
    }
    if (!words) return null;
    await wait(250);
    log.append(el('p', 'aw-said', words)); await wait(450);
    const undo = el('div', 'aw-undo'); undo.innerHTML = '<svg viewBox="0 0 16 16"><path d="M5 4 2 7l3 3M2.5 7H10a3.5 3.5 0 0 1 0 7H7"/></svg>Undo all of this reply';
    log.append(undo);
    return undo;
  }

  function reset() {
    place(CUTS);
    v1.forEach((c) => c.classList.remove('warm', 'hit'));
    wh.forEach((w) => w.classList.remove('in'));
    beats.classList.remove('on'); after.classList.remove('on'); ext.classList.remove('on');
    typed.textContent = ''; hint.hidden = false; away();
    intro();
  }

  // Gemini: a warm film look.
  async function warm() {
    const sug = [...log.querySelectorAll('.aw-sug')][2];
    await point(sug, 0.35, 0.6); sug.classList.add('hot'); await wait(250); await click(); away();
    await sent(ASK[2], false);
    const undo = await reply('Agent', [['Reading the timeline', 650], ['Looking at your footage', 900], ['Evening film on all 5 clips', 900], ['Checking the result', 700]],
      'Every clip has Evening film now: warmer light and a soft grain. The titles stay as they were.', {
        2: async () => {
          light(0);
          for (const c of v1) { c.classList.add('warm', 'hit'); await wait(110); }
          after.classList.add('on');
          setTimeout(() => v1.forEach((c) => c.classList.remove('hit')), 1100);
        },
      });
    await wait(2600);
    return undo;
  }

  // Claude, from its own app: whooshes on the cuts. It joins this chat.
  async function whoosh() {
    for (const c of log.children) c.classList.add('out');
    await wait(300); log.replaceChildren();
    extText.textContent = 'add a whoosh on every cut';
    ext.classList.add('on'); await wait(2300); ext.classList.remove('on'); await wait(350);
    await reply('Desktop agent', [['4 whooshes on the cuts', 300]], null, {
      0: async () => { light(0); for (const w of wh) { w.classList.add('in'); await wait(160); } },
    });
    await wait(2800);
  }

  // Gemini: the cuts onto the beat, the locked music left alone. Then undo.
  async function beat() {
    for (const c of log.children) c.classList.add('out');
    await wait(280); log.replaceChildren();
    const ask = ASK[0];
    await type(ask);
    await sent(ask);
    const undo = await reply('Agent', [['Reading the timeline', 600], ['Listening', 1000], ['Cuts moved onto the beat', 1100], ['Checking the result', 650]],
      'Every cut now lands on a beat. The music track is locked, so it stays exactly as it was.', {
        1: async () => { beats.classList.add('on'); },
        2: async () => {
          place(BEAT); v1.forEach((c) => c.classList.add('hit'));
          lock.classList.remove('ping'); void lock.getBoundingClientRect(); lock.classList.add('ping'); light(2);
          setTimeout(() => v1.forEach((c) => c.classList.remove('hit')), 1100);
        },
      });
    await wait(1400);
    await point(undo, 0.3, 0.55); undo.classList.add('press'); await click(); light(1);
    place(CUTS); beats.classList.remove('on');
    await wait(250); undo.classList.remove('press'); away();
    await wait(2800);
  }

  let running = false;
  async function run() {
    if (running || still) return;
    running = true;
    for (;;) {
      reset(); await wait(1400);
      await warm();
      await whoosh();
      await beat();
      for (const c of log.children) c.classList.add('out');
      await wait(400);
    }
  }

  // Without motion: the warm look, done, as it stands after the first request.
  reset();
  if (still) {
    log.replaceChildren(el('div', 'aw-me', ASK[2]), el('div', 'aw-by', 'Agent'));
    const list = el('ul', 'aw-steps');
    for (const s of ['Reading the timeline', 'Looking at your footage', 'Evening film on all 5 clips', 'Checking the result']) { const li = el('li', 'done', s); list.append(li); }
    log.append(list, el('p', 'aw-said', 'Every clip has Evening film now: warmer light and a soft grain. The titles stay as they were.'));
    v1.forEach((c) => c.classList.add('warm')); after.classList.add('on');
  }
  fit();
}
