// Small pictures of Kinevo's panels, drawn in HTML for the cards on the runway.
// Every function returns markup; nothing here is user input.

const PH = '/assets/photos/';

/** A waveform as an SVG path, the same every load. */
export function wave(width = 300, height = 40, bars = 60, seed = 7) {
  let x = seed, out = '';
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const w = width / bars;
  for (let i = 0; i < bars; i++) {
    const env = 0.35 + 0.65 * Math.abs(Math.sin(i / 7.5));
    const h = Math.max(2, height * env * (0.35 + 0.65 * rnd()));
    out += `<rect x="${(i * w).toFixed(1)}" y="${((height - h) / 2).toFixed(1)}" width="${(w * 0.6).toFixed(1)}" height="${h.toFixed(1)}" rx="1"/>`;
  }
  return `<svg class="wv" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
}

const timeline = () => `
  <div class="m-tl">
    <div class="m-ruler mono"><span>00:00</span><span>00:02</span><span>00:04</span><span>00:06</span></div>
    <div class="m-row"><b class="mono">V2</b><div class="m-lane"><i class="m-title" style="left:4%;width:34%">full throttle</i><i class="m-title" style="left:52%;width:40%">every road has a story</i></div></div>
    <div class="m-row tall"><b class="mono">V1</b><div class="m-lane">
      <i class="m-clip" style="left:0;width:27%;background-image:url(${PH}photo_day.jpg)"></i>
      <i class="m-clip" style="left:28%;width:22%;background-image:url(${PH}photo_rider.jpg)"></i>
      <i class="m-clip" style="left:51%;width:24%;background-image:url(${PH}photo_night.jpg)"></i>
      <i class="m-clip" style="left:76%;width:24%;background-image:url(${PH}film_gate.jpg)"></i>
    </div></div>
    <div class="m-row"><b class="mono">A1</b><div class="m-lane"><i class="m-audio" style="left:0;width:92%">${wave(300, 30, 70, 3)}</i></div></div>
    <div class="m-row"><b class="mono">A2</b><div class="m-lane"><i class="m-audio fx" style="left:24%;width:12%">${wave(60, 30, 14, 9)}</i><i class="m-audio fx" style="left:48%;width:12%">${wave(60, 30, 14, 5)}</i><i class="m-audio fx" style="left:73%;width:12%">${wave(60, 30, 14, 2)}</i></div></div>
    <i class="m-ph" style="left:58%"></i>
  </div>`;

const chat = () => `
  <div class="m-chat">
    <p class="m-you">make the cuts faster and land them on the beat</p>
    <div class="m-ai">
      <span class="m-spark" aria-hidden="true">✦</span>
      <div>
        <p>done. 14 cuts moved onto the beat, with a whoosh on each.</p>
        <div class="m-tools mono"><span>✓ read timeline</span><span>✓ listen</span><span>✓ apply edits</span></div>
      </div>
    </div>
    <p class="m-ask">describe an edit<span class="m-send" aria-hidden="true">↑</span></p>
  </div>`;

const looks = () => `
  <div class="m-looks">
    <figure><span class="m-pic warm" style="background-image:url(${PH}photo_day.jpg)"><i style="background-image:url(${PH}leak_amber.jpg)"></i></span><figcaption>warm instant</figcaption></figure>
    <figure><span class="m-pic mono-look" style="background-image:url(${PH}photo_day.jpg)"></span><figcaption>classic b&amp;w</figcaption></figure>
    <figure><span class="m-pic cross" style="background-image:url(${PH}photo_day.jpg)"></span><figcaption>cross processed</figcaption></figure>
    <ol class="m-stack mono"><li><b>film stock</b> polaroid warm</li><li><b>light</b> amber leak · screen</li><li><b>texture</b> grain 18%</li></ol>
  </div>`;

const sound = () => `
  <div class="m-snd">
    <div class="m-marks mono"><span style="left:14%">whoosh</span><span style="left:41%">pop</span><span style="left:66%">typing</span><span style="left:86%">whoosh</span></div>
    <div class="m-track">${wave(300, 70, 90, 11)}<i style="left:16%"></i><i style="left:43%"></i><i style="left:68%"></i><i style="left:88%"></i></div>
    <div class="m-duck mono"><span>music</span><span class="m-bar"><i></i></span><span>−9 dB under speech</span></div>
  </div>`;

const captions = () => `
  <div class="m-cap" style="background-image:url(${PH}photo_rider.jpg)">
    <div class="m-lock"><small>every road</small><b>story</b><i></i><span class="mono">has one worth telling</span></div>
    <span class="m-safe" aria-hidden="true"></span>
  </div>`;

const animate = () => `
  <div class="m-anim">
    <svg viewBox="0 0 300 120" aria-hidden="true">
      <path class="grid" d="M0 30H300M0 60H300M0 90H300M75 0V120M150 0V120M225 0V120"/>
      <path class="curve" d="M20 100 C 90 100, 110 20, 180 20 S 260 60, 285 60"/>
      <path class="key" d="M20 92l8 8-8 8-8-8z M180 12l8 8-8 8-8-8z M285 52l8 8-8 8-8-8z"/>
    </svg>
    <div class="m-props mono"><span>⏱ scale</span><b>100% → 140%</b><span>⏱ rotation</span><b>0° → 6°</b><span>⏱ speed</span><b>follows the beat</b></div>
  </div>`;

const exportMock = () => `
  <div class="m-exp">
    <p><span>reels</span><span class="mono">1080 × 1920 · 30 fps</span><b>✓</b></p>
    <p><span>tiktok</span><span class="mono">1080 × 1920 · 60 fps</span><b>✓</b></p>
    <p><span>youtube 4k</span><span class="mono">3840 × 2160 · hevc</span><b>…</b></p>
    <p><span>prores 422</span><span class="mono">master</span><b></b></p>
    <div class="m-prog"><span class="mono">exporting reel</span><span class="m-bar"><i></i></span><span class="mono">72%</span></div>
  </div>`;

export const MOCKS = { timeline, chat, looks, sound, captions, animate, export: exportMock };
