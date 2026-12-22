// The end of the runway: cream rises from the bottom like daybreak and the last card asks you to download.
import { finishStart, runLength, smooth } from './run.js';

export function addEnding(run) {
  const dawn = document.getElementById('dawn');
  const endc = document.getElementById('endc');
  const stage = run.stage;
  let last = -1;
  run.onFrame((view) => {
    const f = Math.round(smooth(finishStart() - 300, runLength() - 250, view.cam) * 1000) / 1000;
    if (f === last) return;
    last = f;
    dawn.style.transform = `translate(-50%, 50%) scale(${f.toFixed(3)})`;
    const show = smooth(0.55, 0.95, f);
    endc.style.opacity = String(show);
    endc.style.transform = `translateY(${((1 - show) * 40).toFixed(1)}px)`;
    endc.inert = show < 0.5;
    stage.classList.toggle('dawned', f > 0.45);
    document.body.classList.toggle('dawned', f > 0.45);
  });
}
