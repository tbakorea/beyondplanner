/* A bounded Free launch film. Data loading proceeds in parallel. */
window.startFreeOpening = ({skip = false} = {}) => {
  const video = document.getElementById('bootBrandVideo');
  const button = document.getElementById('freeOpeningSkip');
  let finish, timer;
  const ready = new Promise(resolve => {
    let finished = false;
    finish = () => {
      if (finished) return;
      finished = true; clearTimeout(timer); video?.pause();
      if (button) button.hidden = true;
      resolve();
    };
    if (skip || !video || matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    video.muted = true; video.playsInline = true; video.hidden = false;
    video.addEventListener('ended', finish, {once:true});
    video.addEventListener('error', () => { video.hidden = true; finish(); }, {once:true});
    if (button) { button.hidden = false; button.onclick = finish; }
    timer = setTimeout(finish, 4000);
    try { video.play()?.catch(() => { video.hidden = true; finish(); }); }
    catch { video.hidden = true; finish(); }
  });
  window.freeFinishOpening = finish;
  return ready;
};
