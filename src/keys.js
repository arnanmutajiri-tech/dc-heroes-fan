/* F = full view, 1 to 6 = straight to a hero */
const ids = ['superman', 'wonder', 'flash', 'arrow', 'batman', 'adam'];
export const keys = (free, go) => addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !free()) return; const d = document, r = d.documentElement;
  if (e.key.toLowerCase() === 'f') { if (d.fullscreenElement) d.exitFullscreen(); else if (r.requestFullscreen) r.requestFullscreen().catch(() => {}); }
  else if (ids[e.key - 1]) go(ids[e.key - 1]);
});
