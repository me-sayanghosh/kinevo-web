// The privacy and terms pages: the contents beside the text mark the section you are reading.
// The contact page: the copy button puts the email address on the clipboard.
for (const b of document.querySelectorAll('[data-copy]')) {
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'copied'; } catch { b.textContent = b.dataset.copy; }
    setTimeout(() => { b.textContent = 'copy address'; }, 1800);
  });
}
const links = [...document.querySelectorAll('.toc a')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
if (links.length) {
  const mark = () => {
    let on = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) on = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) on = sections.length - 1;
    links.forEach((a, i) => a.classList.toggle('on', i === on));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
}
