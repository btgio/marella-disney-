/* Reads the game's own words aloud. Add <script src="../kit/talk.js" data-read="#say, #toast"></script> after the page:
   whenever one of those boxes shows new words, the storyteller says them. Recorded clips can be added later in TALK.clips
   (exact words -> file). Nothing is read while the page is hidden, and a new line cuts off the old one. */
(() => {
  'use strict';
  const me = document.currentScript, sel = (me && me.dataset.read) || '#say', skip = (me && me.dataset.skip) || '';
  let voc = null, au = null, on = true, lastT = '', lastAt = 0;
  const T = window.TALK = { clips: {}, pitch: 1.05, rate: .95 };
  try { if (localStorage.getItem('talk-off') === '1') on = false; } catch (e) { on = true; }
  const hush = () => { voSeq++; try { if (au) { au.pause(); au = null; } if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { au = null; } };
  T.hush = hush;
  const VOK = x => String(x || '').replace(/[‘’]/g, "'").replace(/[“”"]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), VOMISS = {}; let VOMAP = null; try { fetch('../../vo/lines.json').then(r => r.ok ? r.json() : {}).then(d => { VOMAP = {}; for (const k in d) VOMAP[VOK(k)] = d[k]; }).catch(() => { VOMAP = {}; }); } catch (e) { VOMAP = {}; }
  // the recorded voices made in ElevenLabs live in one file (the test page holds only so many files); until it arrives the built-in voice reads
  // the voices are split into one small file per game (vo/ai/<game>.json); vo/ai/index.json says which lines exist, and a game's file is fetched the first time one of its lines is said
  let VOPACK = null; const VODATA = {}, VOLOAD = {}; try { fetch('../../vo/ai/index.json').then(r => r.ok ? r.json() : {}).then(d => { VOPACK = {}; for (const g in d) for (const f of d[g]) VOPACK[f] = g; }).catch(() => { VOPACK = {}; }); } catch (e) { VOPACK = {}; }
  const voGet = (f, cb) => { const g = VOPACK && VOPACK[f]; if (!g) return cb(null); if (VODATA[f]) return cb('data:audio/mpeg;base64,' + VODATA[f]); (VOLOAD[g] = VOLOAD[g] || fetch('../../vo/ai/' + g + '.json').then(r => r.ok ? r.json() : {}).then(d => { Object.assign(VODATA, d); }).catch(() => {})).then(() => cb(VODATA[f] ? 'data:audio/mpeg;base64,' + VODATA[f] : null)); };
  const voSrc = f => '../../' + f, voWait = f => VOPACK === null && /^vo\//.test(f);
  T.say = (s, pitch, rate) => {
    s = String(s || '').replace(/[“”]/g, '').replace(/\s+/g, ' ').trim(); if (!s || !on || document.hidden) return;
    const now = performance.now(); if (s === lastT && now - lastAt < 4000) return; lastT = s; lastAt = now; hush();
    if ((VOPACK === null || VOMAP === null) && !T.clips[s]) { const my = voSeq; let n = 0; const later = () => setTimeout(() => { if (my !== voSeq || !on) return; if (VOPACK !== null && VOMAP !== null) { lastT = ''; T.say(s, pitch, rate); } else if (++n < 24) later(); else tts(s, pitch, rate); }, 250); later(); return; }
    if (T.clips[s]) { au = new Audio(T.clips[s]); au.play().catch(() => 0); return; }
    let f = VOMAP && VOMAP[VOK(s)]; if (f && !VOMISS[f] && voWait(f)) { tts(s, pitch, rate); return; } if (f && VOPACK && !VOPACK[f]) f = null; if (f && !VOMISS[f]) { const my0 = voSeq; voGet(f, src => { if (my0 !== voSeq || !on) return; const a = au = new Audio(src || voSrc(f)); let done = false; const miss = () => { if (done) return; done = true; if (a.error) VOMISS[f] = 1; if (au === a) tts(s, pitch, rate); }; a.onerror = miss; a.play().catch(miss); }); return; }
    const pl = VOPACK && VOMAP ? voPlan(s, voHas) : null; if (pl) { const my = voSeq; voRun(pl, (t, d) => { const my2 = voSeq; voGet(VOMAP[VOK(t)], src => { if (my2 !== voSeq) return; if (!src) return d(); const a = au = new Audio(src); a.onended = d; a.onerror = d; a.play().catch(d); }); }, (t, d) => tts1(t, pitch, rate, d), () => my === voSeq && on); return; }
    tts(s, pitch, rate); };

  const voPlan = (s, has) => { const ss = (String(s).match(/[^.!?]+[.!?]*["”’)]*\s*/g) || [String(s)]).map(x => x.trim()).filter(x => /[a-z0-9]/i.test(x)); const out = []; let i = 0; while (i < ss.length) { let j = ss.length, hit = null; for (; j > i; j--) { const t = ss.slice(i, j).join(' '); if (has(t)) { hit = t; break; } } if (hit) { out.push({ rec: 1, t: hit }); i = j; } else { if (out.length && !out[out.length - 1].rec) out[out.length - 1].t += ' ' + ss[i]; else out.push({ rec: 0, t: ss[i] }); i++; } } return out.some(p => p.rec) ? out : null; };
  const voRun = (plan, rec, say1, alive) => { let i = 0; const next = () => { if (!alive() || i >= plan.length) return; const p = plan[i++]; let done = false; const go = () => { if (done) return; done = true; setTimeout(next, 120); }; if (p.rec) rec(p.t, go); else { say1(p.t, go); setTimeout(go, 1800 + p.t.length * 85); } }; next(); };
  const voHas = t => { const f = VOMAP && VOMAP[VOK(t)]; return !!(f && VOPACK && VOPACK[f]); }; let voSeq = 0;
  const tts1 = (t, pitch, rate, d) => { try { const S = window.speechSynthesis; if (!S) return d(); if (!voc) tts('', pitch, rate); const u = new SpeechSynthesisUtterance(t); if (voc) u.voice = voc; u.pitch = pitch || T.pitch; u.rate = rate || T.rate; u.onend = d; u.onerror = d; S.speak(u); } catch (e) { d(); } };
  const tts = (s, pitch, rate) => {
    try {
      const S = window.speechSynthesis; if (!S) return;
      if (!voc) { const v = S.getVoices().filter(a => /^en/i.test(a.lang)); voc = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Samantha', 'Ava', 'Microsoft Zira'].map(n => v.find(a => a.name.includes(n))).find(Boolean) || v.find(a => /en.US/i.test(a.lang)) || v[0] || null; }
      const parts_ = t => { const o = []; let c = ''; for (const w of (t.match(/[^.!?]+[.!?]*["”’)]*\s*/g) || [t])) { if ((c + w).length > 220 && c) { o.push(c.trim()); c = ''; } c += w; } if (c.trim()) o.push(c.trim()); return o; }; parts_(s).forEach(p => { const u = new SpeechSynthesisUtterance(p); if (voc) u.voice = voc; u.pitch = pitch || T.pitch; u.rate = rate || T.rate; S.speak(u); });
    } catch (e) { hush(); }
  };
  const shown = e => { if (!e.isConnected) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .2) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const words = e => { const c = e.cloneNode(true); c.querySelectorAll('script,style,svg,canvas' + (skip ? ',' + skip : '')).forEach(x => x.remove()); return (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim(); };
  const seen = new WeakMap(), due = new Map();
  const check = (e, n = 0) => { clearTimeout(due.get(e)); due.set(e, setTimeout(() => { if (!shown(e)) { if (n < 8) check(e, n + 1); else seen.set(e, ''); return; } const w = words(e); if (w && w !== seen.get(e)) { seen.set(e, w); T.say(w); } }, n ? 250 : 160)); };
  const watch = () => { document.querySelectorAll(sel).forEach(e => { if (e.__talk) return; e.__talk = 1; seen.set(e, shown(e) ? words(e) : ''); new MutationObserver(() => check(e)).observe(e, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); }); };
  const go = () => { watch(); new MutationObserver(watch).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
  addEventListener('pagehide', hush); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  addEventListener('message', e => { if (e.data && e.data.kit === 'pause' && e.data.on) hush(); });
})();
