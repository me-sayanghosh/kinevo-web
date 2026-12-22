import { createRun } from './run.js';
import { addCards } from './cards.js';
import { addEnding } from './ending.js';
import { wireDownloads } from './get.js';

document.documentElement.classList.replace('no-js', 'js');
const run = createRun();
addCards(run);
addEnding(run);
wireDownloads();

// Links to a stretch of the runway, such as #sound, scroll to it.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && run.go(a.getAttribute('href').slice(1))) e.preventDefault();
});
if (location.hash) run.go(location.hash.slice(1), true);
addEventListener('hashchange', () => run.go(location.hash.slice(1)));
