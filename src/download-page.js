import { PLATFORMS } from './config.js';
import { shortDate } from './releases.js';
import { wireInstall } from './install.js';

const result = await wireInstall();
const list = document.querySelector('#rels');
for (const r of result.releases ?? []) {
  const li = document.createElement('li');
  const head = document.createElement('h3');
  head.textContent = `v${r.version}`;
  const when = document.createElement('span');
  when.className = 'mono';
  when.textContent = [shortDate(r.date), Object.keys(r.files).map((k) => PLATFORMS[k].name.toLowerCase()).join(' · ')].filter(Boolean).join(' — ');
  const body = document.createElement('p');
  body.textContent = r.notes.replace(/\n*SHA-256 of [^\n]*$/gm, '').trim() || 'no notes';
  li.append(head, when, body);
  list.append(li);
}
