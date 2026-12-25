// Playback helpers for Karphs Music. Sits on top of the player and never replaces it.
(() => {
  const $ = (s) => document.querySelector(s), click = (id) => $(id)?.click();
  const get = (k) => { try { return localStorage.getItem(k) } catch { return null } };
  const set = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
  const seen = new WeakSet();
  let audio = null;
  function hook(a) {
    audio = a;
    if (seen.has(a)) return;
    seen.add(a); a.preload = 'auto';
    const vol = parseFloat(get('kp-vol'));
    if (vol >= 0 && vol <= 1) a.volume = vol;
    let tried = '', timer = 0;
    // one reload per song, back at the same spot. Streamed (blob:) audio is left to the player
    const recover = () => {
      const src = a.currentSrc;
      if (!src || src.startsWith('blob:') || tried === src) return;
      tried = src; const at = a.currentTime;
      a.addEventListener('loadedmetadata', () => { if (a.currentSrc === src) { a.currentTime = at; a.play().catch(() => {}) } }, { once: true });
      a.load();
    };
    a.addEventListener('volumechange', () => set('kp-vol', a.volume));
    a.addEventListener('error', () => { if (a.error?.code === 2) recover() });
    a.addEventListener('waiting', () => { clearTimeout(timer); timer = setTimeout(() => { if (!a.paused && a.readyState < 3) recover() }, 10000) });
    for (const e of ['playing', 'pause', 'emptied']) a.addEventListener(e, () => clearTimeout(timer));
    a.addEventListener('playing', () => {
      if (!('mediaSession' in navigator)) return;
      const art = $('#now-art')?.src;
      navigator.mediaSession.metadata = new MediaMetadata({ title: $('#now-title')?.textContent || '', artist: $('#now-artist')?.textContent || '', artwork: art ? [{ src: art }] : [] });
      for (const [act, id] of [['previoustrack', '#prev-btn'], ['nexttrack', '#next-btn']]) navigator.mediaSession.setActionHandler(act, () => click(id));
      document.title = ($('#now-title')?.textContent || 'Karphs Music') + ' | Karphs Music';
    });
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { hook(this); return play.call(this) };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,button,a')) return;
    if (e.key === ' ') { e.preventDefault(); click('#play-btn') }
    else if (e.key === 'n') click('#next-btn');
    else if (e.key === 'p') click('#prev-btn');
    else if (e.key === '/') { e.preventDefault(); $('#search-input')?.focus() }
    else if (audio && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) audio.currentTime += e.key === 'ArrowRight' ? 5 : -5;
  });
  const back = Object.assign(document.createElement('a'), { id: 'kp-back', href: '/', textContent: 'Back to the Pond' });
  $('.header-tools')?.before(back);
})();
