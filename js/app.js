/* ==========================================================================
   StreamVault — app logic
   Sections: config · utils · state · TMDB · cards · layers · player ·
             hero · views (home/grid/live/saved/settings) · modals · search ·
             events · PWA · boot
   No inline handlers: all interactions use data-action + one delegated listener.
   ========================================================================== */
'use strict';

/* ─── Config ─── */
const CONFIG = {
  // TMDB key is visible to anyone who opens the page. For anything public, create your own key
  // (https://www.themoviedb.org/settings/api) or proxy requests through a tiny server.
  TMDB_KEY: '8f8c7b0e8aefce789115fc66fd672df1',
  TMDB_HOSTS: ['https://api.tmdb.org/3', 'https://api.themoviedb.org/3'],
  IMG_CARD: 'https://image.tmdb.org/t/p/w342',
  IMG: 'https://image.tmdb.org/t/p/w500',
  IMG_STILL: 'https://image.tmdb.org/t/p/w300',
  IMG_BACK: 'https://image.tmdb.org/t/p/w1280',
  VIDY: 'https://vidy.st',
  SPORTS_API: 'https://sportsbite.org/api/schedule',
  DEFAULT_COLOR: '007502',
  HERO_MS: 8000,
};

const GENRES = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy', 'History', 'Horror', 'Music', 'Mystery', 'Romance', 'Sci-Fi', 'Thriller', 'War', 'Western'];
const GENRE_MOVIE = { Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99, Drama: 18, Family: 10751, Fantasy: 14, History: 36, Horror: 27, Music: 10402, Mystery: 9648, Romance: 10749, 'Sci-Fi': 878, Thriller: 53, War: 10752, Western: 37 };
const GENRE_TV = { Action: 10759, Adventure: 10759, Animation: 16, Comedy: 35, Crime: 80, Documentary: 99, Drama: 18, Family: 10751, Fantasy: 10765, History: 36, Horror: 27, Music: 10402, Mystery: 9648, Romance: 10749, 'Sci-Fi': 10765, Thriller: 53, War: 10768, Western: 37 };
const GENRE_NAME = Object.fromEntries(Object.entries(GENRE_MOVIE).map(([n, id]) => [id, n]));
const TABS = { home: 'Home', movies: 'Movies', tv: 'TV Shows', live: 'Live Sports', saved: 'My List', settings: 'Settings' };
const BASE_TITLE = document.title;
const NO_POSTER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 450'%3E%3Crect fill='%23122012' width='300' height='450'/%3E%3Ctext x='150' y='230' text-anchor='middle' fill='%235f755f' font-family='sans-serif' font-size='16'%3ENo image%3C/text%3E%3C/svg%3E";

/* ─── Icons ─── */
const I = {
  play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  star: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  heart: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  info: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  close: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chevL: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  chevR: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  external: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>',
};
const SPORT_ICON = { football: '⚽', basketball: '🏀', motorsports: '🏎️', 'american-football': '🏈', hockey: '🏒', baseball: '⚾', tennis: '🎾', cricket: '🏏', rugby: '🏉', fighting: '🥊', golf: '⛳' };

/* ─── Utils ─── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => (s == null ? '' : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'));
const safeUrl = u => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '');
const arr = v => (Array.isArray(v) ? v : []);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const timeoutSignal = ms => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

function runtimeStr(m) {
  if (!m) return '';
  const h = Math.floor(m / 60), mins = m % 60;
  return h > 0 ? `${h}h ${mins}m` : `${mins}m`;
}
function fmtTime(s) {
  s = Math.max(0, Math.floor(Number(s) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ } },
  getStr(key, fallback = '') { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  setStr(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
};

function toast(msg, { error = false, ms = 3200 } = {}) {
  const el = document.createElement('div');
  el.className = 'toast' + (error ? ' error' : '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
}

/* ─── State ─── */
const state = {
  tab: 'home',
  genre: '',
  cw: arr(store.get('sv_cw', [])),
  saved: arr(store.get('sv_saved', [])),
  last: store.get('sv_last_watched', null),
  name: store.getStr('sv_name'),
  prefs: { autoplay: true, autoNext: true, ...(store.get('sv_prefs', {}) || {}) },
};
let renderToken = 0; // bumped on every view render so stale async fills are ignored

/* ─── Accent colour ─── */
const getColor = () => (store.getStr('sv_player_color', CONFIG.DEFAULT_COLOR).replace(/#/g, '').trim().toUpperCase() || CONFIG.DEFAULT_COLOR);
function applyAccent(hex) {
  const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const root = document.documentElement.style;
  root.setProperty('--accent', '#' + hex);
  root.setProperty('--on-accent', lum > 0.6 ? '#04120a' : '#ffffff');
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = '#' + hex;
}
function setColor(raw) {
  const hex = String(raw).replace(/#/g, '').trim().toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(hex)) return false;
  store.setStr('sv_player_color', hex);
  applyAccent(hex);
  return true;
}
applyAccent(getColor());

/* ─── TMDB ─── */
const apiCache = new Map();
let hostIdx = 0;
function tmdb(path, params = {}) {
  const key = path + '?' + new URLSearchParams(params).toString();
  if (apiCache.has(key)) return apiCache.get(key);
  const p = (async () => {
    let err;
    for (let i = 0; i < CONFIG.TMDB_HOSTS.length; i++) {
      const host = CONFIG.TMDB_HOSTS[(hostIdx + i) % CONFIG.TMDB_HOSTS.length];
      try {
        const res = await fetch(`${host}${path}?${new URLSearchParams({ ...params, api_key: CONFIG.TMDB_KEY })}`, { signal: timeoutSignal(10000) });
        if (res.ok) { hostIdx = (hostIdx + i) % CONFIG.TMDB_HOSTS.length; return await res.json(); }
        err = new Error(`TMDB responded ${res.status}`);
        if (res.status === 404) break;
      } catch (e) { err = e; }
    }
    throw err || new Error('TMDB request failed');
  })();
  apiCache.set(key, p);
  p.catch(() => apiCache.delete(key)); // never cache failures
  if (apiCache.size > 300) apiCache.delete(apiCache.keys().next().value);
  return p;
}

function norm(m, forceType) {
  const type = m.media_type === 'person' ? 'person' : (forceType || m.media_type || (m.title !== undefined ? 'movie' : (m.known_for_department ? 'person' : 'tv')));
  const date = m.release_date || m.first_air_date || '';
  return {
    id: m.id,
    type,
    title: m.title || m.name || m.original_title || m.original_name || '',
    year: date.slice(0, 4),
    rating: typeof m.vote_average === 'number' ? m.vote_average : 0,
    poster: m.poster_path ? CONFIG.IMG_CARD + m.poster_path : (m.profile_path ? CONFIG.IMG_CARD + m.profile_path : ''),
    dept: m.known_for_department || '',
  };
}

/* ─── Card builders ─── */
function cardHTML(raw, forceType) {
  const it = raw && raw.__norm ? raw : { ...norm(raw, forceType), __norm: true };
  if (it.type === 'person') {
    return `<article class="card card-person"><div class="card-main" role="button" tabindex="0" data-action="actor" data-id="${it.id}" aria-label="${esc(it.title)}">` +
      `<div class="poster-wrap"><img class="poster" src="${esc(it.poster || NO_POSTER)}" loading="lazy" decoding="async" alt="" data-fallback></div>` +
      `<div class="card-body"><div class="card-name">${esc(it.title)}</div><div class="card-sub">${esc(it.dept || 'Cast & Crew')}</div></div></div></article>`;
  }
  const saved = isSaved(it.id);
  const showType = it.showType;
  return `<article class="card"><div class="card-main" role="button" tabindex="0" data-action="open" data-id="${it.id}" data-type="${it.type}" aria-label="${esc(it.title)}${it.year ? ' (' + it.year + ')' : ''}">` +
    `<div class="poster-wrap"><img class="poster" src="${esc(it.poster || NO_POSTER)}" loading="lazy" decoding="async" alt="" data-fallback>` +
    `<div class="poster-overlay"><span class="play-orb">${I.play}</span></div>` +
    (it.rating > 0 ? `<span class="card-rating">${I.star}${it.rating.toFixed(1)}</span>` : '') +
    (showType ? `<span class="card-type">${it.type === 'tv' ? 'TV' : 'Movie'}</span>` : '') +
    `</div><div class="card-body"><div class="card-name">${esc(it.title)}</div><div class="card-sub">${esc(it.year || (it.type === 'tv' ? 'TV Show' : 'Movie'))}</div></div></div>` +
    `<button class="card-save save-btn ${saved ? 'on' : ''}" data-action="save" data-save-id="${it.id}" data-id="${it.id}" data-type="${it.type}" data-title="${esc(it.title)}" data-img="${esc(it.poster)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from' : 'Add to'} My List: ${esc(it.title)}">${I.heart}</button></article>`;
}
function buildCards(items, forceType, opts = {}) {
  const list = arr(items).filter(m => m && m.id);
  if (!list.length) return emptyHTML('🎞️', 'No titles found', 'Try a different filter or search.', true);
  return list.map(m => { const n = { ...norm(m, forceType), __norm: true, ...opts }; return cardHTML(n); }).join('');
}
function emptyHTML(icon, title, text = '', small = false) {
  return `<div class="state ${small ? 'state-sm' : ''}"><div class="state-icon">${icon}</div><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
}
function errorHTML(msg) {
  return `<div class="state state-sm"><div class="state-icon">📡</div><h3>${esc(msg)}</h3><p>Check your connection and try again.</p><button class="btn btn-outline btn-sm" data-action="retry">Try again</button></div>`;
}
const spinnerHTML = () => '<div class="spinner" role="status" aria-label="Loading"><i></i><i></i><i></i></div>';
const skelCards = n => Array(n).fill('<div class="card skel-card" aria-hidden="true"><div class="skel poster-sk"></div><div class="skel line-sk"></div></div>').join('');

function resumePoint(it) {
  const p = Number(it.startAt || it.currentTime || 0), d = Number(it.duration || 0);
  return d > 0 && p / d > 0.95 ? 0 : Math.floor(p);
}
const isResumable = it => !(it.type === 'movie' && it.progress >= 0.95) && (Number(it.startAt || it.currentTime || 0) > 0 || it.progress > 0);

function cwCardHTML(it) {
  const pos = Number(it.startAt || it.currentTime || 0), dur = Number(it.duration || 0);
  const pct = clamp(Math.round((dur > 0 ? pos / dur : (it.progress || 0)) * 100), 0, 100);
  const label = it.type === 'tv' && it.season ? `S${it.season} E${it.episode}` : 'Movie';
  const left = dur > pos ? `${fmtTime(dur - pos)} left` : `Resume at ${fmtTime(pos)}`;
  return `<article class="card card-wide"><div class="card-main" role="button" tabindex="0" data-action="resume" data-id="${it.id}" aria-label="Resume ${esc(it.title)}">` +
    `<div class="thumb-wrap"><img class="thumb" src="${esc(it.img || NO_POSTER)}" loading="lazy" decoding="async" alt="" data-fallback>` +
    `<span class="thumb-time">${I.play}${fmtTime(pos)}</span><div class="thumb-bar"><i style="width:${Math.max(4, pct)}%"></i></div></div>` +
    `<div class="card-body"><div class="card-name">${esc(it.title)}</div><div class="card-sub">${label} · ${left}</div></div></div>` +
    `<button class="cw-remove" data-action="remove-cw" data-id="${it.id}" aria-label="Remove ${esc(it.title)} from Continue Watching">${I.close.replace('class="ico"', 'class="ico" width="13" height="13"')}</button></article>`;
}

function rowSection({ title, id, body, sub = '' }) {
  return `<section class="section" aria-labelledby="${id}-t"><div class="section-head"><div><h2 class="section-title" id="${id}-t">${esc(title)}</h2>${sub ? `<p class="section-sub">${esc(sub)}</p>` : ''}</div></div>` +
    `<div class="row-wrap"><button class="row-btn prev" data-action="scroll-row" data-dir="-1" data-target="${id}" aria-label="Scroll ${esc(title)} left" tabindex="-1">${I.chevL}</button>` +
    `<div class="row" id="${id}">${body}</div>` +
    `<button class="row-btn next" data-action="scroll-row" data-dir="1" data-target="${id}" aria-label="Scroll ${esc(title)} right" tabindex="-1">${I.chevR}</button></div></section>`;
}

/* ─── Saved list & continue watching ─── */
const getCW = id => state.cw.find(c => String(c.id) === String(id));
const isSaved = id => state.saved.some(s => String(s.id) === String(id));
function saveLists() { store.set('sv_cw', state.cw); store.set('sv_saved', state.saved); }

function toggleSaved(d) {
  const idx = state.saved.findIndex(s => String(s.id) === String(d.id));
  if (idx >= 0) state.saved.splice(idx, 1);
  else state.saved.unshift({ id: Number(d.id), title: d.title, img: d.img, type: d.type, ts: Date.now() });
  store.set('sv_saved', state.saved);
  const on = idx < 0;
  $$(`[data-save-id="${d.id}"]`).forEach(b => {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    const l = $('.lbl', b); if (l) l.textContent = on ? 'In My List' : 'Add to List';
  });
  toast(on ? `Added “${d.title}” to My List` : `Removed “${d.title}”`);
  if (state.tab === 'saved') renderView();
}
function removeCW(id) {
  state.cw = state.cw.filter(c => String(c.id) !== String(id));
  if (state.last && String(state.last.id) === String(id)) state.last = state.cw[0] || null;
  store.set('sv_cw', state.cw); store.set('sv_last_watched', state.last);
  renderCW();
}
function renderCW() {
  const slot = $('#cwSlot'); if (!slot) return;
  const items = state.cw.filter(isResumable);
  slot.innerHTML = items.length ? rowSection({ title: 'Continue Watching', id: 'cwRow', body: items.map(cwCardHTML).join('') }) : '';
}

/* ─── Layers (modals, search, player) ─── */
const layers = [];
function openLayer(el, onClose) {
  if (layers.some(l => l.el === el)) return;
  layers.push({ el, onClose, prev: document.activeElement });
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => (($('[data-autofocus]', el) || $('.modal-close', el) || el)).focus({ preventScroll: true }));
}
function closeLayer(el) {
  const i = layers.findIndex(l => l.el === el); if (i < 0) return;
  const [l] = layers.splice(i, 1);
  el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
  if (!layers.length) document.body.classList.remove('no-scroll');
  l.onClose && l.onClose();
  if (l.prev && l.prev.isConnected && !layers.length) l.prev.focus({ preventScroll: true });
}
function trapFocus(e) {
  const top = layers[layers.length - 1]; if (!top || e.key !== 'Tab') return;
  const f = $$('a[href],button:not([disabled]),input:not([hidden]),select,[tabindex]:not([tabindex="-1"])', top.el).filter(n => n.offsetParent !== null);
  if (!f.length) { e.preventDefault(); return; }
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === top.el)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
const modalEl = $('#modalBackdrop'), actorEl = $('#actorBackdrop'), searchEl = $('#searchOverlay'), playerEl = $('#player');
const closeModal = () => closeLayer(modalEl);
const closeActor = () => closeLayer(actorEl);

/* ─── Player ─── */
const player = { id: 0, title: '', img: '', type: 'movie', season: 0, episode: 0, seasons: [] };
let progressDirty = false, lastPersist = 0;

function vidyUrl(type, id, season, episode, start) {
  const q = new URLSearchParams({ color: getColor(), autoplay: String(state.prefs.autoplay) });
  if (type === 'tv') {
    q.set('nextEpisode', 'true'); q.set('episodeSelector', 'true'); q.set('autoplayNextEpisode', String(state.prefs.autoNext));
  }
  if (start > 0) q.set('progress', String(Math.floor(start)));
  return `${CONFIG.VIDY}/${type === 'tv' ? `tv/${id}/${season}/${episode}` : `movie/${id}`}?${q}`;
}

function setFrame(url) {
  const frame = $('#playerFrame'), loading = $('#playerLoading');
  loading.classList.remove('done');
  frame.onload = () => loading.classList.add('done');
  frame.src = url;
}

function startPlayback(o) {
  const cw = getCW(o.id);
  const title = o.title || cw?.title || 'Untitled', img = o.img || cw?.img || '';
  let season = o.season, episode = o.episode, start = o.start;
  if (o.type === 'tv') {
    if (season == null) { season = cw?.season || 1; episode = cw?.episode || 1; }
    if (start == null) start = cw && cw.season == season && cw.episode == episode ? resumePoint(cw) : 0;
  } else if (start == null) start = cw ? resumePoint(cw) : 0;
  openPlayer({ id: Number(o.id), type: o.type, title, img, season: Number(season) || 1, episode: Number(episode) || 1, start: start || 0 });
}

function openPlayer({ id, type, title, img, season, episode, start }) {
  closeModal(); closeActor(); closeLayer(searchEl);
  Object.assign(player, { id, type, title, img, season: type === 'tv' ? season : 0, episode: type === 'tv' ? episode : 0, seasons: [] });
  $('#playerServers').hidden = true;
  $('#playerEps').hidden = type !== 'tv';
  updatePlayerLabels();
  setFrame(vidyUrl(type, id, season, episode, start));
  openLayer(playerEl, onPlayerClosed);
  if (type === 'tv') {
    tmdb(`/tv/${id}`).then(d => {
      if (player.id !== id) return;
      player.seasons = arr(d.seasons).filter(s => s.season_number > 0).map(s => ({ n: s.season_number, eps: s.episode_count || 0 }));
      updatePlayerLabels();
    }).catch(() => {});
  }
}

function updatePlayerLabels() {
  if (player.type === 'tv') {
    $('#playerNow').textContent = `${player.title} · S${player.season} E${player.episode}`;
    $('#epLabel').textContent = `S${player.season} E${player.episode}`;
    const first = player.seasons[0]?.n ?? 1;
    $('#epPrev').disabled = player.season <= first && player.episode <= 1;
    const cur = player.seasons.find(s => s.n === player.season);
    const lastSeason = player.seasons[player.seasons.length - 1]?.n;
    $('#epNext').disabled = !!cur && cur.eps > 0 && player.episode >= cur.eps && player.season >= lastSeason;
  } else if (player.type === 'movie') {
    $('#playerNow').textContent = player.title;
  }
}

function stepEpisode(dir) {
  if (player.type !== 'tv') return;
  let s = player.season, e = player.episode + dir;
  const idx = player.seasons.findIndex(x => x.n === s);
  if (dir > 0) {
    const cur = player.seasons[idx];
    if (cur && cur.eps > 0 && e > cur.eps) {
      const next = player.seasons[idx + 1]; if (!next) return;
      s = next.n; e = 1;
    }
  } else if (e < 1) {
    const prev = player.seasons[idx - 1]; if (!prev) return;
    s = prev.n; e = prev.eps || 1;
  }
  persistProgress();
  player.season = s; player.episode = e;
  updatePlayerLabels();
  setFrame(vidyUrl('tv', player.id, s, e, 0));
  recordProgress(0, 0, 'step');
}

function onPlayerClosed() {
  persistProgress();
  const frame = $('#playerFrame'); frame.onload = null; frame.src = 'about:blank';
  $('#playerServers').hidden = true; $('#playerServers').innerHTML = '';
  $('#playerEps').hidden = true;
  Object.assign(player, { id: 0, type: 'movie', seasons: [] });
  if (state.tab === 'home') { renderCW(); renderResumePill(); }
}

/* Progress tracking — in-memory on every event, flushed to localStorage at most every ~4s */
function recordProgress(cur, dur, evt) {
  if (!player.id || player.type === 'live') return;
  cur = Math.floor(cur || 0); dur = Math.floor(dur || 0);
  // Ignore position-0 events (opening a title, or a player that fires `play` before seeking) so they
  // never create an entry or overwrite a saved resume point.
  if (evt !== 'step' && cur < 1) return;
  let item = getCW(player.id);
  if (!item) {
    if (evt === 'step') return;
    item = { id: player.id, startAt: 0, currentTime: 0, duration: 0, progress: 0 };
  }
  Object.assign(item, { title: player.title || item.title, img: player.img || item.img, type: player.type, ts: Date.now() });
  if (player.type === 'tv') { item.season = player.season; item.episode = player.episode; }
  if (evt !== 'step') { item.startAt = cur; item.currentTime = cur; }
  else { item.startAt = 0; item.currentTime = 0; item.progress = 0; }
  if (dur > 0) item.duration = dur;
  if (evt === 'ended') item.progress = 1;
  else if (item.duration > 0 && evt !== 'step') item.progress = clamp(cur / item.duration, 0, 1);
  state.cw = [item, ...state.cw.filter(c => String(c.id) !== String(item.id))].slice(0, 30);
  state.last = { ...item };
  progressDirty = true;
  if (evt !== 'timeupdate' || Date.now() - lastPersist > 4000) persistProgress();
}
function persistProgress() {
  if (!progressDirty) return;
  store.set('sv_cw', state.cw); store.set('sv_last_watched', state.last);
  progressDirty = false; lastPersist = Date.now();
}
window.addEventListener('pagehide', persistProgress);
document.addEventListener('visibilitychange', () => { if (document.hidden) persistProgress(); });

// Vidy posts playback events to window.parent. Only trust messages from our own player iframe.
window.addEventListener('message', e => {
  if (e.source !== $('#playerFrame').contentWindow) return;
  let p = e.data;
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch { return; } }
  if (!p || typeof p !== 'object') return;
  const d = p.type === 'PLAYER_EVENT' && p.data && typeof p.data === 'object' ? p.data : p;
  if (['timeupdate', 'play', 'pause', 'ended'].includes(d.event)) {
    // If Vidy reports which episode is playing (e.g. after its own auto-next), follow it.
    if (player.type === 'tv' && Number.isInteger(d.season) && Number.isInteger(d.episode) && (d.season !== player.season || d.episode !== player.episode)) {
      player.season = d.season; player.episode = d.episode; updatePlayerLabels();
    }
    recordProgress(Number(d.currentTime) || 0, Number(d.duration) || 0, d.event);
  } else if (p.type === 'MEDIA_DATA' && p.data) {
    store.setStr('sv_media_data', typeof p.data === 'string' ? p.data : JSON.stringify(p.data));
  }
});

/* ─── Hero carousel ─── */
const hero = { items: [], idx: 0, timer: null, built: false };
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function initHero() {
  const el = $('#hero');
  el.hidden = false;
  if (hero.built) { renderResumePill(); startHero(); return; }
  el.innerHTML = '<div class="hero-empty">' + spinnerHTML() + '</div>';
  try {
    const d = await tmdb('/trending/movie/week');
    hero.items = arr(d.results).filter(m => m.backdrop_path).slice(0, 6);
    if (!hero.items.length) { el.hidden = true; return; }
    el.innerHTML = hero.items.map((m, i) => {
      const poster = m.poster_path ? CONFIG.IMG + m.poster_path : '';
      const genres = arr(m.genre_ids).map(g => GENRE_NAME[g]).filter(Boolean).slice(0, 3);
      const saved = isSaved(m.id);
      return `<article class="slide ${i === 0 ? 'active' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${hero.items.length}" ${i ? 'aria-hidden="true"' : ''}>` +
        `<img class="slide-bg" src="${CONFIG.IMG_BACK + m.backdrop_path}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">` +
        `<div class="slide-content"><div class="slide-kicker">#${i + 1} Trending this week</div>` +
        `<h2 class="hero-title">${esc(m.title)}</h2>` +
        `<div class="hero-meta">${m.vote_average > 0 ? `<span class="chip chip-rating">${I.star}${m.vote_average.toFixed(1)}</span>` : ''}` +
        `${m.release_date ? `<span>${m.release_date.slice(0, 4)}</span>` : ''}${genres.map(g => `<span class="chip">${g}</span>`).join('')}</div>` +
        `<p class="hero-plot">${esc(m.overview)}</p>` +
        `<div class="hero-actions">` +
        `<button class="btn btn-primary" data-action="play" data-id="${m.id}" data-type="movie" data-title="${esc(m.title)}" data-img="${esc(poster)}" ${i ? 'tabindex="-1"' : ''}>${I.play}<span class="lbl">${getCW(m.id) && isResumable(getCW(m.id)) ? 'Resume' : 'Play now'}</span></button>` +
        `<button class="btn btn-ghost" data-action="open" data-id="${m.id}" data-type="movie" ${i ? 'tabindex="-1"' : ''}>${I.info}More info</button>` +
        `<button class="btn btn-ghost save-btn ${saved ? 'on' : ''}" data-action="save" data-save-id="${m.id}" data-id="${m.id}" data-type="movie" data-title="${esc(m.title)}" data-img="${esc(poster)}" aria-pressed="${saved}" ${i ? 'tabindex="-1"' : ''}>${I.heart}<span class="lbl">${saved ? 'In My List' : 'Add to List'}</span></button>` +
        `</div></div></article>`;
    }).join('') +
      `<div class="hero-dots" role="tablist" aria-label="Choose slide">${hero.items.map((m, i) => `<button class="hero-dot ${i === 0 ? 'active' : ''}" role="tab" data-action="hero-go" data-idx="${i}" aria-label="Show slide ${i + 1}: ${esc(m.title)}" aria-selected="${i === 0}"><i></i></button>`).join('')}</div>` +
      '<div id="resumePillSlot"></div>';
    hero.idx = 0; hero.built = true;
    heroGo(0);
    el.style.setProperty('--hero-ms', CONFIG.HERO_MS + 'ms');
    renderResumePill();
    startHero();
    el.onmouseenter = el.onfocusin = stopHero;
    el.onmouseleave = el.onfocusout = startHero;
  } catch (e) {
    console.error('Hero failed', e);
    el.hidden = true;
  }
}
function renderResumePill() {
  const slot = $('#resumePillSlot'); if (!slot) return;
  const lw = state.last;
  if (!lw || !lw.id || !isResumable(lw)) { slot.innerHTML = ''; return; }
  const sub = lw.type === 'tv' && lw.season ? `S${lw.season} E${lw.episode}` : 'Movie';
  slot.innerHTML = `<button class="resume-pill" data-action="resume" data-id="${lw.id}" title="Resume">${I.play}<span>Recently watched: ${esc(lw.title)} (${sub} · ${fmtTime(lw.currentTime)})</span></button>`;
}
function heroGo(i) {
  const slides = $$('#hero .slide'); if (!slides.length) return;
  hero.idx = (i + slides.length) % slides.length;
  // Lazy images inside hidden slides never fetch, so make the current and next backdrops eager.
  [hero.idx, (hero.idx + 1) % slides.length].forEach(n => { const im = $('.slide-bg', slides[n]); if (im) im.loading = 'eager'; });
  slides.forEach((s, n) => {
    const on = n === hero.idx;
    s.classList.toggle('active', on);
    on ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true');
    $$('button', s).forEach(b => (on ? b.removeAttribute('tabindex') : b.setAttribute('tabindex', '-1')));
  });
  $$('#hero .hero-dot').forEach((d, n) => { d.classList.toggle('active', n === hero.idx); d.setAttribute('aria-selected', n === hero.idx); });
}
function startHero() {
  stopHero();
  if (!hero.built || state.tab !== 'home' || reduceMotion() || hero.items.length < 2) return;
  const el = $('#hero');
  // restart the dot-fill animation in sync with the timer
  el.classList.remove('playing'); void el.offsetWidth; el.classList.add('playing');
  hero.timer = setInterval(() => { if (!document.hidden && !layers.length) { heroGo(hero.idx + 1); el.classList.remove('playing'); void el.offsetWidth; el.classList.add('playing'); } }, CONFIG.HERO_MS);
}
function stopHero() { clearInterval(hero.timer); hero.timer = null; $('#hero').classList.remove('playing'); }

/* ─── Router & views ─── */
const view = () => $('#view');
const tabFromHash = () => { const m = location.hash.match(/^#\/(\w+)/); return m && TABS[m[1]] ? m[1] : 'home'; };

function setTab(tab) {
  state.tab = tab; state.genre = pendingGenre; pendingGenre = '';
  stopSportsTimer();
  $$('[data-tab]').forEach(a => {
    const on = a.dataset.tab === tab;
    a.classList.toggle('active', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  document.title = tab === 'home' ? BASE_TITLE : `${TABS[tab]} · StreamVault`;
  const showGenres = ['home', 'movies', 'tv'].includes(tab);
  $('#genreBar').hidden = !showGenres;
  if (showGenres) renderGenreBar();
  if (tab === 'home') initHero(); else { $('#hero').hidden = true; stopHero(); }
  renderView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderGenreBar() {
  $('#genreBar').innerHTML = ['', ...GENRES].map(g => `<button class="pill ${state.genre === g ? 'active' : ''}" data-action="genre" data-genre="${esc(g)}" aria-pressed="${state.genre === g}">${g || 'All'}</button>`).join('');
}
let pendingGenre = '';
function selectGenre(g) {
  if (!['home', 'movies', 'tv'].includes(state.tab)) {
    // Jump to Home with the genre applied (setTab consumes pendingGenre)
    pendingGenre = g;
    if (location.hash === '#/home') setTab('home'); else location.hash = '#/home';
    return;
  }
  state.genre = g; renderGenreBar(); renderView();
}

function renderView() {
  const token = ++renderToken;
  const v = view();
  stopSportsTimer();
  switch (state.tab) {
    case 'home': viewHome(v, token); break;
    case 'movies': viewGrids(v, 'movie', token); break;
    case 'tv': viewGrids(v, 'tv', token); break;
    case 'live': viewLive(v); break;
    case 'saved': viewSaved(v); break;
    case 'settings': v.innerHTML = settingsHTML(); break;
  }
}

async function fillRow(id, loader, type, token) {
  try {
    const d = await loader();
    const el = document.getElementById(id);
    if (token !== renderToken || !el) return;
    el.innerHTML = buildCards(arr(d.results).slice(0, 18), type);
  } catch {
    const el = document.getElementById(id);
    if (token === renderToken && el) el.innerHTML = errorHTML('Couldn’t load this row');
  }
}

/* Endpoint helpers — genre-aware so every row responds to the genre bar */
function listLoader(type, kind, page = 1) {
  const g = state.genre, gid = g && (type === 'movie' ? GENRE_MOVIE[g] : GENRE_TV[g]);
  const base = { page: String(page) };
  if (gid) {
    const params = { ...base, with_genres: String(gid), sort_by: kind === 'top' ? 'vote_average.desc' : 'popularity.desc' };
    if (kind === 'top') params['vote_count.gte'] = '500';
    return () => tmdb(`/discover/${type}`, params);
  }
  if (kind === 'top') return () => tmdb(`/${type}/top_rated`, base);
  if (kind === 'trending') return () => tmdb(`/trending/${type}/week`, base);
  return () => tmdb(`/${type}/popular`, base);
}

function viewHome(v, token) {
  const g = state.genre;
  v.innerHTML =
    (state.name ? `<p class="greeting">Welcome back, <strong>${esc(state.name)}</strong></p>` : '') +
    '<div id="cwSlot"></div>' +
    rowSection({ title: g ? `${g} Movies` : 'Trending Movies', id: 'rowTrend', body: skelCards(9) }) +
    rowSection({ title: g ? `${g} Shows` : 'Trending TV Shows', id: 'rowTv', body: skelCards(9) }) +
    rowSection({ title: g ? `Top Rated ${g} Movies` : 'Top Rated Movies', id: 'rowTop', body: skelCards(9) }) +
    rowSection({ title: g ? `Top Rated ${g} Shows` : 'Top Rated TV Shows', id: 'rowTopTv', body: skelCards(9) });
  renderCW();
  fillRow('rowTrend', listLoader('movie', 'trending'), 'movie', token);
  fillRow('rowTv', listLoader('tv', 'trending'), 'tv', token);
  fillRow('rowTop', listLoader('movie', 'top'), 'movie', token);
  fillRow('rowTopTv', listLoader('tv', 'top'), 'tv', token);
}

/* Movies / TV tabs: two paginated grids */
const grids = {};
function viewGrids(v, type, token) {
  const label = type === 'movie' ? 'Movies' : 'TV Shows';
  v.innerHTML = ['pop', 'top'].map(kind =>
    `<section class="section"><div class="section-head"><h2 class="section-title">${kind === 'pop' ? 'Popular' : 'Top Rated'} ${label}${state.genre ? ` · ${esc(state.genre)}` : ''}</h2></div>` +
    `<div class="card-grid" id="grid-${kind}">${skelCards(12)}</div><div class="load-more" id="more-${kind}" hidden><button class="btn btn-outline" data-action="more" data-kind="${kind}">Load more</button></div></section>`).join('');
  ['pop', 'top'].forEach(kind => {
    grids[kind] = { page: 0, type, kind, token, seen: new Set(), busy: false };
    loadMore(kind);
  });
}
async function loadMore(kind) {
  const g = grids[kind]; if (!g || g.busy) return;
  g.busy = true; g.page++;
  const grid = document.getElementById(`grid-${kind}`), more = document.getElementById(`more-${kind}`);
  const btn = more && $('button', more);
  if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
  try {
    const d = await listLoader(g.type, kind === 'pop' ? 'popular' : 'top', g.page)();
    if (g.token !== renderToken || !grid) return;
    const fresh = arr(d.results).filter(m => m.id && !g.seen.has(m.id));
    fresh.forEach(m => g.seen.add(m.id));
    if (g.page === 1) grid.innerHTML = '';
    if (g.page === 1 && !fresh.length) grid.innerHTML = emptyHTML('🎞️', 'No titles found', 'Try a different genre.');
    else grid.insertAdjacentHTML('beforeend', fresh.map(m => cardHTML({ ...norm(m, g.type), __norm: true })).join(''));
    more.hidden = g.page >= Math.min(d.total_pages || 1, 25);
  } catch {
    g.page--;
    if (g.token === renderToken && grid) {
      if (grid.querySelector('.skel-card')) grid.innerHTML = errorHTML('Couldn’t load titles');
      else toast('Couldn’t load more — try again', { error: true });
      if (more) more.hidden = false;
    }
  } finally {
    g.busy = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Load more'; }
  }
}

function viewSaved(v) {
  if (!state.saved.length) {
    v.innerHTML = `<div class="state">${'<div class="state-icon">♡</div>'}<h3>Your list is empty</h3><p>Tap the heart on any title to save it for later.</p><a class="btn btn-accent" href="#/home">Browse titles</a></div>`;
    return;
  }
  v.innerHTML = `<section class="section"><div class="section-head"><h2 class="section-title">My List (${state.saved.length})</h2></div><div class="card-grid">` +
    state.saved.map(s => cardHTML({ __norm: true, id: s.id, type: s.type, title: s.title, year: '', rating: 0, poster: s.img, showType: true })).join('') + '</div></section>';
}

/* ─── Live sports ─── */
const sports = { events: [], map: {}, at: 0, filter: 'all', query: '', error: false, timer: null };
function stopSportsTimer() { clearInterval(sports.timer); sports.timer = null; }

async function loadSports(force) {
  if (!force && sports.events.length && Date.now() - sports.at < 30000) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const res = await fetch(`${CONFIG.SPORTS_API}?date=${today}&limit=60`, { headers: { Accept: 'application/json' }, signal: timeoutSignal(10000) });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    sports.events = arr(data.events).filter(e => e && e.id != null);
    sports.events.forEach(e => { sports.map[e.id] = e; });
    sports.at = Date.now(); sports.error = false;
  } catch (e) {
    console.warn('SportsBite fetch failed', e);
    sports.error = true;
  }
}

function kickoffLabel(e) {
  let d = e.starts_at ? new Date(e.starts_at) : null;
  if ((!d || isNaN(d)) && e.kickoff_time) d = new Date(`${e.date || new Date().toISOString().slice(0, 10)}T${e.kickoff_time.slice(0, 8)}Z`);
  if (!d || isNaN(d)) return 'TBA';
  const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? t : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${t}`;
}
const startMs = e => { const d = new Date(e.starts_at || ''); return isNaN(d) ? Infinity : d.getTime(); };

function matchCardHTML(e) {
  const live = e.status === 'live', n = arr(e.streams).length;
  const home = e.teams?.home, away = e.teams?.away;
  const logo = (t, cls) => { const u = safeUrl(t?.logo); return u ? `<img src="${esc(u)}" alt="" loading="lazy" data-hide>` : ''; };
  const tour = e.tournament?.name || (e.sport ? String(e.sport).toUpperCase() : 'Sports');
  const tlogo = safeUrl(e.tournament?.logo);
  const body = home?.name && away?.name
    ? `<div class="match-team">${logo(home)}<span>${esc(home.name)}</span></div><div class="match-team">${logo(away)}<span>${esc(away.name)}</span></div>`
    : `<div class="match-title">${esc(e.title)}</div><div class="match-sport">${esc((SPORT_ICON[e.sport] || '') + ' ' + (e.sport || '').replace(/-/g, ' '))}</div>`;
  const watch = safeUrl(e.watch_url);
  const acts = n
    ? `<button class="btn btn-primary btn-sm" data-action="play-event" data-event="${esc(e.id)}" data-server="0">${I.play}Watch</button>` + (watch ? `<button class="btn btn-ghost btn-sm" data-action="open-url" data-url="${esc(watch)}" aria-label="Open in new tab">${I.external}</button>` : '')
    : (watch ? `<button class="btn btn-ghost btn-sm" data-action="open-url" data-url="${esc(watch)}">Info ${I.external}</button>` : '<span>Upcoming</span>');
  return `<article class="match-card ${live ? 'is-live' : ''}"><div class="match-main" role="button" tabindex="0" data-action="open-event" data-event="${esc(e.id)}" aria-label="${esc(e.title)}">` +
    `<div class="match-head"><div class="match-tour">${tlogo ? `<img src="${esc(tlogo)}" alt="" data-hide>` : ''}<span>${esc(tour)}</span></div>` +
    (live ? '<span class="badge-live"><i></i>LIVE</span>' : `<span class="badge-time">🕒 ${esc(kickoffLabel(e))}</span>`) + '</div>' +
    `<div class="match-body">${body}</div></div>` +
    `<div class="match-foot"><span class="streams">${n ? `${n} stream${n > 1 ? 's' : ''} available` : 'Streams open near kickoff'}</span><div class="acts">${acts}</div></div></article>`;
}

function viewLive(v) {
  v.innerHTML = `<section class="section"><div class="section-head"><div><h2 class="section-title">Live matches &amp; fixtures</h2><p class="section-sub">Multi-server streams powered by SportsBite</p></div></div>` +
    `<div class="live-tools"><div class="live-filters" id="liveFilters" role="toolbar" aria-label="Filter by sport"></div>` +
    `<div class="field-inline">${I.search}<input class="input" id="liveSearch" type="search" placeholder="Filter teams or leagues" aria-label="Filter matches" value="${esc(sports.query)}"></div></div>` +
    `<div class="live-meta" id="liveMeta"></div>` +
    `<div class="match-grid" id="matchGrid">${spinnerHTML()}</div></section>`;
  const refresh = async force => { await loadSports(force); paintSports(); };
  refresh(false);
  sports.timer = setInterval(() => refresh(true), 60000);
}

function paintSports() {
  const grid = $('#matchGrid'); if (!grid || state.tab !== 'live') return;
  const events = sports.events;
  const liveCount = events.filter(e => e.status === 'live').length;
  const kinds = [...new Set(events.map(e => e.sport).filter(Boolean))];
  if (sports.filter !== 'all' && sports.filter !== 'live' && !kinds.includes(sports.filter)) sports.filter = 'all';
  $('#liveFilters').innerHTML =
    `<button class="pill ${sports.filter === 'all' ? 'active' : ''}" data-action="sport" data-sport="all">All<span class="count">${events.length}</span></button>` +
    `<button class="pill ${sports.filter === 'live' ? 'active' : ''}" data-action="sport" data-sport="live"><span class="live-dot"></span>Live now<span class="count">${liveCount}</span></button>` +
    kinds.map(k => `<button class="pill ${sports.filter === k ? 'active' : ''}" data-action="sport" data-sport="${esc(k)}">${SPORT_ICON[k] || '🏆'} ${esc(k.replace(/-/g, ' '))}</button>`).join('');
  const q = sports.query.trim().toLowerCase();
  let list = events.filter(e => (sports.filter === 'all' || (sports.filter === 'live' ? e.status === 'live' : e.sport === sports.filter)) &&
    (!q || [e.title, e.tournament?.name, e.teams?.home?.name, e.teams?.away?.name].some(s => s && String(s).toLowerCase().includes(q))));
  list = list.sort((a, b) => (b.status === 'live') - (a.status === 'live') || startMs(a) - startMs(b));
  const meta = $('#liveMeta');
  if (sports.error && !events.length) {
    grid.innerHTML = errorHTML('Couldn’t load fixtures'); meta.innerHTML = '';
  } else {
    grid.innerHTML = list.length ? list.map(matchCardHTML).join('') : emptyHTML('🏆', 'No fixtures found', q ? 'Try clearing the filter.' : 'Pick another sport, or check back closer to kickoff.');
    meta.innerHTML = `${sports.at ? `Updated ${new Date(sports.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ` : ''}auto-refreshes every minute · <button data-action="sports-refresh">Refresh now</button>${sports.error ? ' · <span style="color:#ff7b7b">last refresh failed</span>' : ''}`;
  }
}

function openEvent(id) {
  const e = sports.map[id]; if (!e) return;
  if (arr(e.streams).length) playEvent(id, 0);
  else if (safeUrl(e.watch_url)) window.open(e.watch_url, '_blank', 'noopener');
  else showKickoff(e);
}
function showKickoff(e) {
  const box = $('#modalBox');
  box.innerHTML = `<button class="modal-close" data-action="close-modal" aria-label="Close">${I.close}</button><div class="modal-scroll"><div class="actor-body">` +
    `<p class="tag-type">${esc(e.tournament?.name || e.sport || 'Sports')} · Upcoming</p><h2 class="modal-name" style="margin-top:6px">${esc(e.title)}</h2>` +
    `<div class="info-grid" style="grid-template-columns:1fr"><div><label>Kickoff (your time)</label><span style="font-size:20px;font-weight:700">${esc(kickoffLabel(e))}</span></div>` +
    `<div><span style="color:var(--text-dim)">Streams usually go live 15–30 minutes before kickoff. Check back shortly.</span></div></div>` +
    `<div class="modal-actions">${safeUrl(e.watch_url) ? `<button class="btn btn-primary" data-action="open-url" data-url="${esc(e.watch_url)}">Open on SportsBite ${I.external}</button>` : ''}<button class="btn btn-ghost" data-action="close-modal">Close</button></div></div></div>`;
  box.setAttribute('aria-label', e.title);
  openLayer(modalEl);
}
function playEvent(id, idx) {
  const e = sports.map[id]; if (!e) return;
  const streams = arr(e.streams); if (!streams.length) return;
  closeModal();
  idx = clamp(idx, 0, streams.length - 1);
  const s = streams[idx], url = safeUrl(s.embed_url);
  if (!url) { toast('This stream has no playable link', { error: true }); return; }
  Object.assign(player, { id: 0, type: 'live', title: e.title, season: 0, episode: 0, seasons: [] });
  $('#playerEps').hidden = true;
  const bar = $('#playerServers'); bar.hidden = false;
  const direct = safeUrl(e.watch_url) || url;
  bar.innerHTML = streams.map((x, i) => `<button class="chip-btn ${i === idx ? 'active' : ''}" data-action="server" data-event="${esc(id)}" data-server="${i}">${esc(x.name || 'Server ' + (i + 1))} (${esc(x.quality || 'HD')})</button>`).join('') +
    `<button class="chip-btn" data-action="open-url" data-url="${esc(direct)}" title="Open the stream in a new tab, useful if the embed is blocked">Pop out ${I.external}</button>`;
  $('#playerNow').textContent = `${e.title} · ${s.name || 'Live'}`;
  setFrame(url);
  openLayer(playerEl, onPlayerClosed);
}
function switchServer(id, idx) {
  const e = sports.map[id], s = arr(e?.streams)[idx], url = safeUrl(s?.embed_url); if (!url) return;
  $$('#playerServers [data-action="server"]').forEach((b, i) => b.classList.toggle('active', i === idx));
  $('#playerNow').textContent = `${e.title} · ${s.name || 'Live'}`;
  setFrame(url);
}

/* ─── Settings ─── */
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function settingsHTML() {
  const color = getColor();
  const presets = [['Brand green', '007502'], ['Lime glow', '8AF58B'], ['Emerald', '22C55E'], ['Electric cyan', '00D4FF'], ['Violet', '8B5CF6'], ['Amber', 'F59E0B'], ['Crimson', 'E50914']];
  const lw = state.last;
  const lwHTML = lw && lw.id
    ? `<div class="last-card"><img src="${esc(lw.img || NO_POSTER)}" alt="" data-fallback><div><div class="t">${esc(lw.title)}</div><div class="m">${lw.type === 'tv' && lw.season ? `Season ${lw.season}, Episode ${lw.episode}` : 'Movie'} · ${fmtTime(lw.currentTime)} (${Math.round((lw.progress || 0) * 100)}%)</div><button class="btn btn-accent btn-sm" data-action="resume" data-id="${lw.id}">${I.play}Resume</button></div></div>`
    : '<p class="note" style="margin:0 0 14px">Nothing watched yet — start a movie or episode and it will show up here.</p>';
  const tog = (key, title, desc) => `<div class="toggle-row"><div><strong>${title}</strong><small>${desc}</small></div><label class="switch"><input type="checkbox" data-pref="${key}" ${state.prefs[key] ? 'checked' : ''} aria-label="${title}"><i></i></label></div>`;
  return `<div class="settings"><h2>Settings</h2>` +
    `<section class="panel"><h3>Profile</h3><p class="desc">Used for the greeting on the home page. Stored only on this device.</p><div class="field" style="margin:0"><label for="setName">Display name</label><input class="input" id="setName" data-setting="name" maxlength="40" value="${esc(state.name)}" placeholder="Your name" autocomplete="nickname"></div></section>` +
    `<section class="panel"><h3>Accent colour</h3><p class="desc">Recolours the whole app and is sent to the Vidy player so its controls match.</p>` +
    `<div class="swatches" role="group" aria-label="Preset colours">${presets.map(([n, h]) => `<button class="swatch ${color === h ? 'active' : ''}" style="background:#${h}" data-action="color" data-hex="${h}" title="${n} (#${h})" aria-label="${n}" aria-pressed="${color === h}"></button>`).join('')}</div>` +
    `<div class="color-row"><input type="color" id="colorPicker" value="#${color.toLowerCase()}" aria-label="Pick a custom colour"><input class="input" id="colorHex" maxlength="7" value="${color}" aria-label="Hex colour" placeholder="007502"><button class="btn btn-accent btn-sm" data-action="color-apply">Apply</button></div>` +
    `<p class="note">Player parameter: <code>?color=${color}</code></p></section>` +
    `<section class="panel"><h3>Playback</h3><p class="desc" style="margin-bottom:10px">Applied the next time you start a title.</p>${tog('autoplay', 'Autoplay', 'Start playing as soon as the player loads')}${tog('autoNext', 'Autoplay next episode', 'Continue to the next episode when one ends')}</section>` +
    `<section class="panel"><h3>Last watched</h3><p class="desc">Your playback position is cached from Vidy’s live <code>timeupdate</code> events.</p>${lwHTML}<button class="btn btn-outline btn-sm" data-action="clear-cache">Clear metadata cache</button></section>` +
    `<section class="panel"><h3>Sync &amp; data</h3><p class="desc">Export My List, Continue Watching and settings as JSON, then import on another device.</p><div class="btn-row"><button class="btn btn-accent btn-sm" data-action="export">Export data</button><button class="btn btn-outline btn-sm" data-action="import">Import data</button></div></section>` +
    `<section class="panel"><h3>Install as an app</h3><p class="desc">Fast, fullscreen, offline-ready. ${isStandalone() ? 'StreamVault is running as an installed app.' : isIOS() ? 'On iOS Safari: tap Share, then “Add to Home Screen”.' : 'Works on Android, Chrome, Edge and desktop browsers.'}</p><button class="btn btn-accent btn-sm" data-action="install" ${isStandalone() ? 'disabled' : ''}>${isStandalone() ? '✓ Installed' : 'Install StreamVault'}</button></section>` +
    `<section class="panel"><h3>Clear data</h3><div class="btn-row"><button class="btn btn-outline btn-sm" data-action="clear-cw">Clear Continue Watching</button><button class="btn btn-outline btn-sm" data-action="clear-saved">Clear My List</button><button class="btn btn-danger btn-sm" data-action="reset">Reset everything</button></div></section></div>`;
}

function exportData() {
  const data = { version: 3, name: state.name, continueWatching: state.cw, savedList: state.saved, lastWatched: state.last, playerColor: getColor(), prefs: state.prefs, exportedAt: new Date().toISOString() };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `streamvault-backup-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!d || typeof d !== 'object') throw new Error('bad');
      const okItem = x => x && typeof x === 'object' && x.id != null;
      if (Array.isArray(d.continueWatching)) state.cw = d.continueWatching.filter(okItem).slice(0, 30);
      if (Array.isArray(d.savedList)) state.saved = d.savedList.filter(okItem);
      if (d.lastWatched && okItem(d.lastWatched)) state.last = d.lastWatched;
      if (d.playerColor) setColor(d.playerColor);
      if (typeof d.name === 'string') { state.name = d.name.slice(0, 40); store.setStr('sv_name', state.name); }
      if (d.prefs && typeof d.prefs === 'object') { state.prefs = { ...state.prefs, autoplay: !!d.prefs.autoplay, autoNext: !!d.prefs.autoNext }; store.set('sv_prefs', state.prefs); }
      saveLists(); store.set('sv_last_watched', state.last);
      toast('Backup imported'); renderView();
    } catch { toast('That file isn’t a valid StreamVault backup', { error: true }); }
  };
  reader.readAsText(file);
}

/* ─── Title modal ─── */
async function openModal(id, forceType) {
  closeActor(); closeLayer(searchEl);
  const box = $('#modalBox');
  const isOpen = layers.some(l => l.el === modalEl);
  box.innerHTML = `<button class="modal-close" data-action="close-modal" aria-label="Close">${I.close}</button><div class="modal-scroll">${spinnerHTML()}</div>`;
  if (!isOpen) openLayer(modalEl);
  try {
    let type = forceType === 'tv' ? 'tv' : 'movie', data;
    try { data = await tmdb(`/${type}/${id}`, { append_to_response: 'credits,recommendations' }); }
    catch { type = type === 'movie' ? 'tv' : 'movie'; data = await tmdb(`/${type}/${id}`, { append_to_response: 'credits,recommendations' }); }
    if (!layers.some(l => l.el === modalEl)) return; // closed while loading

    const title = data.title || data.name || '';
    const poster = data.poster_path ? CONFIG.IMG + data.poster_path : '';
    const backdrop = data.backdrop_path ? CONFIG.IMG_BACK + data.backdrop_path : poster;
    const rating = data.vote_average || 0, isTv = type === 'tv';
    const cw = getCW(id), saved = isSaved(id);
    const year = (data.release_date || data.first_air_date || '').slice(0, 4);
    const runtime = isTv ? (data.episode_run_time?.[0] || 0) : (data.runtime || 0);
    const seasons = arr(data.seasons).filter(s => s.season_number > 0);
    const cast = arr(data.credits?.cast).slice(0, 6);
    const makers = arr(data.created_by).length ? data.created_by : arr(data.credits?.crew).filter(c => c.job === 'Director').slice(0, 3);
    const related = arr(data.recommendations?.results).slice(0, 12);
    const resumable = cw && isResumable(cw);
    const playLabel = resumable ? (isTv && cw.season ? `Resume S${cw.season} E${cw.episode}` : `Resume ${fmtTime(resumePoint(cw))}`) : 'Play';
    const defSeason = cw?.season && seasons.some(s => s.season_number === cw.season) ? cw.season : seasons[0]?.season_number;
    const people = list => list.length ? list.map(p => `<span class="link" role="button" tabindex="0" data-action="actor" data-id="${p.id}">${esc(p.name)}</span>`).join(', ') : 'N/A';

    box.setAttribute('aria-label', title);
    box.innerHTML = `<button class="modal-close" data-action="close-modal" aria-label="Close">${I.close}</button><div class="modal-scroll">` +
      `<div class="modal-hero">${backdrop ? `<img src="${esc(backdrop)}" alt="">` : ''}</div><div class="modal-body">` +
      `<h2 class="modal-name">${esc(title)}</h2>` +
      `<div class="modal-meta">${rating > 0 ? `<span class="chip chip-rating">${I.star}${rating.toFixed(1)}</span>` : ''}${year ? `<span>${year}</span>` : ''}${runtime ? `<span>${runtimeStr(runtime)}</span>` : ''}<span class="tag-type">${isTv ? 'TV Show' : 'Movie'}</span>${isTv && data.number_of_seasons ? `<span>${data.number_of_seasons} season${data.number_of_seasons > 1 ? 's' : ''}</span>` : ''}</div>` +
      `<div class="modal-genres">${arr(data.genres).map(g => `<button class="genre-chip" data-action="genre-jump" data-genre="${esc(g.name)}">${esc(g.name)}</button>`).join('')}</div>` +
      `<p class="modal-plot">${esc(data.overview || 'No description available.')}</p>` +
      `<div class="modal-actions"><button class="btn btn-primary" data-autofocus data-action="play" data-id="${id}" data-type="${type}" data-title="${esc(title)}" data-img="${esc(isTv ? backdrop || poster : poster)}">${I.play}${esc(playLabel)}</button>` +
      `<button class="btn btn-ghost save-btn ${saved ? 'on' : ''}" data-action="save" data-save-id="${id}" data-id="${id}" data-type="${type}" data-title="${esc(title)}" data-img="${esc(poster)}" aria-pressed="${saved}">${I.heart}<span class="lbl">${saved ? 'In My List' : 'Add to List'}</span></button></div>` +
      `<div class="info-grid"><div><label>Cast</label><span>${people(cast)}</span></div><div><label>${arr(data.created_by).length ? 'Creators' : 'Directors'}</label><span>${people(makers)}</span></div>` +
      `<div><label>Languages</label><span>${arr(data.spoken_languages).map(l => esc(l.english_name || l.name)).join(', ') || 'N/A'}</span></div><div><label>Status</label><span>${esc(data.status || 'Released')}</span></div></div>` +
      (isTv && seasons.length ? `<h3 class="sub-title" style="margin-top:0">Episodes</h3><select class="select" id="seasonSel" data-season-for="${id}" aria-label="Season">${seasons.map(s => `<option value="${s.season_number}" ${s.season_number === defSeason ? 'selected' : ''}>Season ${s.season_number} (${s.episode_count} eps)</option>`).join('')}</select><div class="ep-list" id="epList">${spinnerHTML()}</div>` : '') +
      (related.length ? `<h3 class="sub-title">More like this</h3><div class="row-wrap"><div class="row" id="relatedRow">${buildCards(related, type)}</div></div>` : '') +
      `</div></div>`;
    modalMeta = { id, title, img: backdrop || poster, type, title };
    if (isTv && seasons.length) loadEpisodes(id, defSeason);
    const focusEl = $('[data-autofocus]', box); if (focusEl) focusEl.focus({ preventScroll: true });
  } catch (err) {
    box.innerHTML = `<button class="modal-close" data-action="close-modal" aria-label="Close">${I.close}</button><div class="modal-scroll">${errorHTML('Couldn’t load details')}</div>`;
  }
}
let modalMeta = null;

async function loadEpisodes(tvId, season) {
  const list = $('#epList'); if (!list) return;
  list.innerHTML = spinnerHTML();
  try {
    const d = await tmdb(`/tv/${tvId}/season/${season}`);
    if (!document.getElementById('epList')) return;
    const eps = arr(d.episodes), cw = getCW(tvId);
    if (!eps.length) { list.innerHTML = emptyHTML('📺', 'No episodes yet', '', true); return; }
    list.innerHTML = eps.map(ep => {
      const cur = cw && cw.season == season && cw.episode == ep.episode_number;
      return `<div class="ep ${cur ? 'current' : ''}" role="button" tabindex="0" data-action="play" data-id="${tvId}" data-type="tv" data-season="${season}" data-episode="${ep.episode_number}" data-title="${esc(modalMeta?.id == tvId ? modalMeta.title : cw?.title || '')}" data-img="${esc(modalMeta?.id == tvId ? modalMeta.img : cw?.img || '')}" aria-label="Play episode ${ep.episode_number}: ${esc(ep.name)}">` +
        `<img class="ep-thumb" src="${esc(ep.still_path ? CONFIG.IMG_STILL + ep.still_path : NO_POSTER)}" loading="lazy" alt="" data-fallback>` +
        `<div class="ep-info"><div class="ep-title">${cur ? '▶ ' : ''}${ep.episode_number}. ${esc(ep.name)}</div><div class="ep-plot">${esc(ep.overview || 'No overview available.')}</div>` +
        `<div class="ep-meta">${ep.runtime ? runtimeStr(ep.runtime) : ''}${ep.vote_average ? ` · ★ ${ep.vote_average.toFixed(1)}` : ''}${ep.air_date ? ` · ${esc(ep.air_date)}` : ''}</div></div></div>`;
    }).join('');
  } catch { list.innerHTML = errorHTML('Couldn’t load episodes'); }
}

/* ─── Actor modal ─── */
async function openActor(id) {
  const box = $('#actorBox');
  box.innerHTML = `<button class="modal-close" data-action="close-actor" aria-label="Close">${I.close}</button><div class="modal-scroll">${spinnerHTML()}</div>`;
  if (!layers.some(l => l.el === actorEl)) openLayer(actorEl);
  try {
    const p = await tmdb(`/person/${id}`, { append_to_response: 'combined_credits' });
    const credits = arr(p.combined_credits?.cast).filter(c => c.poster_path).sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    const seen = new Set(), uniq = credits.filter(c => { const k = c.media_type + c.id; return seen.has(k) ? false : seen.add(k); }).slice(0, 20);
    const bio = p.biography || '';
    box.setAttribute('aria-label', p.name);
    box.innerHTML = `<button class="modal-close" data-action="close-actor" aria-label="Close">${I.close}</button><div class="modal-scroll"><div class="actor-body"><div class="actor-top">` +
      `${p.profile_path ? `<img class="actor-photo" src="${CONFIG.IMG + p.profile_path}" alt="${esc(p.name)}">` : ''}` +
      `<div class="actor-info"><h2 class="actor-name">${esc(p.name)}</h2><div class="actor-role">${esc(p.known_for_department || 'Acting')}${p.birthday ? ` · Born ${esc(p.birthday)}` : ''}${p.place_of_birth ? ` · ${esc(p.place_of_birth)}` : ''}</div>` +
      `<p class="actor-bio" id="actorBio">${esc(bio || 'No biography available.')}</p>${bio.length > 400 ? '<button class="link-btn" data-action="bio-toggle">Read more</button>' : ''}</div></div>` +
      `<h3 class="sub-title" style="margin-top:0">Known for</h3><div class="row-wrap"><div class="row">${buildCards(uniq)}</div></div></div></div>`;
  } catch { box.innerHTML = `<button class="modal-close" data-action="close-actor" aria-label="Close">${I.close}</button><div class="modal-scroll">${errorHTML('Couldn’t load this person')}</div>`; }
}

/* ─── Search ─── */
const search = { q: '', results: [], filter: 'all', seq: 0 };
function openSearch(q = '') {
  const input = $('#searchInput');
  openLayer(searchEl);
  if (q) input.value = q;
  input.focus();
}
function closeSearch() { closeLayer(searchEl); }
async function runSearch(q) {
  const out = $('#searchResults'), chips = $('#searchChips'), seq = ++search.seq;
  search.q = q;
  if (!q) { out.innerHTML = '<p class="search-hint">Start typing to search. Press <kbd>Esc</kbd> to close.</p>'; chips.hidden = true; return; }
  out.innerHTML = spinnerHTML();
  try {
    const d = await tmdb('/search/multi', { query: q, include_adult: 'false' });
    if (seq !== search.seq) return; // a newer query superseded this one
    search.results = arr(d.results).filter(r => r.media_type !== 'collection' && (r.poster_path || r.profile_path));
    paintSearch();
  } catch { if (seq === search.seq) out.innerHTML = errorHTML('Search failed'); }
}
function paintSearch() {
  const out = $('#searchResults'), chips = $('#searchChips');
  const count = t => search.results.filter(r => t === 'all' || r.media_type === t).length;
  if (!search.results.length) { chips.hidden = true; out.innerHTML = emptyHTML('🔍', 'No results found', 'Try a different title, show or actor.'); return; }
  chips.hidden = false;
  chips.innerHTML = [['all', 'All'], ['movie', 'Movies'], ['tv', 'TV'], ['person', 'People']].filter(([t]) => count(t) || t === 'all')
    .map(([t, l]) => `<button class="pill ${search.filter === t ? 'active' : ''}" data-action="search-filter" data-type="${t}">${l}<span class="count">${count(t)}</span></button>`).join('');
  const list = search.results.filter(r => search.filter === 'all' || r.media_type === search.filter);
  out.innerHTML = `<div class="card-grid">${list.length ? buildCards(list, undefined, { showType: true }) : ''}</div>` + (list.length ? '' : emptyHTML('🔍', 'Nothing in this category'));
}
$('#searchInput').addEventListener('input', debounce(e => runSearch(e.target.value.trim()), 300));

/* ─── Delegated events ─── */
const num = v => (v === undefined || v === '' ? undefined : Number(v));
document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]'); if (t) handleAction(t, e);
  // click on a backdrop (outside the dialog) closes it
  if (e.target === modalEl) closeModal();
  if (e.target === actorEl) closeActor();
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-action]')) { e.preventDefault(); handleAction(e.target, e); return; }
  if (e.key === 'Tab') trapFocus(e);
  if (e.key === 'Escape' && layers.length) { const top = layers[layers.length - 1].el; closeLayer(top); return; }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if (!typing && !layers.length && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); openSearch(); }
  if (layers.length && layers[layers.length - 1].el === playerEl && !typing && player.type === 'tv') {
    if (e.key === 'ArrowRight' && e.shiftKey) stepEpisode(1);
    if (e.key === 'ArrowLeft' && e.shiftKey) stepEpisode(-1);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-season-for]')) loadEpisodes(t.dataset.seasonFor, t.value);
  else if (t.matches('[data-pref]')) { state.prefs[t.dataset.pref] = t.checked; store.set('sv_prefs', state.prefs); }
  else if (t.matches('[data-setting="name"]')) { state.name = t.value.trim(); store.setStr('sv_name', state.name); toast('Name saved'); }
  else if (t.id === 'colorPicker') { setColor(t.value); renderView(); toast('Accent colour updated'); }
  else if (t.id === 'importFile' && t.files[0]) { importData(t.files[0]); t.value = ''; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'liveSearch') { sports.query = e.target.value; paintSports(); }
});
// Broken images → placeholder (capture phase: error events don't bubble)
document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName !== 'IMG') return;
  if (t.hasAttribute('data-hide')) t.style.display = 'none';
  else if (t.hasAttribute('data-fallback') && !t.dataset.fb) { t.dataset.fb = '1'; t.src = NO_POSTER; }
}, true);
window.addEventListener('hashchange', () => setTab(tabFromHash()));

function handleAction(t, e) {
  const d = t.dataset;
  switch (d.action) {
    case 'open': closeLayer(searchEl); openModal(d.id, d.type); break;
    case 'actor': openActor(d.id); break;
    case 'play':
      startPlayback({ id: d.id, type: d.type, title: d.title, img: d.img, season: num(d.season), episode: num(d.episode), start: num(d.start) });
      break;
    case 'resume': { const c = getCW(d.id) || (state.last && String(state.last.id) === String(d.id) ? state.last : null); c ? startPlayback({ id: c.id, type: c.type || 'movie', title: c.title, img: c.img }) : openModal(d.id); break; }
    case 'save': toggleSaved({ id: d.id, type: d.type, title: d.title, img: d.img }); break;
    case 'remove-cw': removeCW(d.id); break;
    case 'genre': selectGenre(d.genre); break;
    case 'genre-jump': closeModal(); selectGenre(d.genre); window.scrollTo({ top: 0 }); break;
    case 'scroll-row': { const row = document.getElementById(d.target); if (row) row.scrollBy({ left: Number(d.dir) * row.clientWidth * 0.85, behavior: 'smooth' }); break; }
    case 'more': loadMore(d.kind); break;
    case 'retry': renderView(); break;
    case 'hero-go': heroGo(Number(d.idx)); startHero(); break;
    case 'open-search': openSearch(); break;
    case 'close-search': closeSearch(); break;
    case 'search-filter': search.filter = d.type; paintSearch(); break;
    case 'close-modal': closeModal(); break;
    case 'close-actor': closeActor(); break;
    case 'close-player': closeLayer(playerEl); break;
    case 'bio-toggle': { const b = $('#actorBio'); b.classList.toggle('expanded'); t.textContent = b.classList.contains('expanded') ? 'Show less' : 'Read more'; break; }
    case 'ep-prev': stepEpisode(-1); break;
    case 'ep-next': stepEpisode(1); break;
    case 'sport': sports.filter = d.sport; paintSports(); break;
    case 'sports-refresh': loadSports(true).then(paintSports); break;
    case 'open-event': openEvent(d.event); break;
    case 'play-event': playEvent(d.event, Number(d.server) || 0); break;
    case 'server': switchServer(d.event, Number(d.server) || 0); break;
    case 'open-url': { const u = safeUrl(d.url); if (u) window.open(u, '_blank', 'noopener'); break; }
    case 'color': setColor(d.hex); renderView(); toast('Accent colour updated'); break;
    case 'color-apply': { const v = $('#colorHex').value; if (setColor(v)) { renderView(); toast('Accent colour updated'); } else toast('Enter a valid 6-digit hex colour, e.g. 007502', { error: true }); break; }
    case 'export': exportData(); break;
    case 'import': $('#importFile').click(); break;
    case 'clear-cache': apiCache.clear(); toast('Metadata cache cleared'); break;
    case 'clear-cw': if (confirm('Clear all Continue Watching history?')) { state.cw = []; state.last = null; saveLists(); store.set('sv_last_watched', null); renderView(); toast('Continue Watching cleared'); } break;
    case 'clear-saved': if (confirm('Clear your entire My List?')) { state.saved = []; saveLists(); renderView(); toast('My List cleared'); } break;
    case 'reset': if (confirm('This erases ALL StreamVault data on this device. Continue?')) { try { localStorage.clear(); } catch { /* ignore */ } location.reload(); } break;
    case 'install': handleInstall(); break;
    case 'dismiss-install': dismissInstall(); break;
  }
}

/* ─── PWA install ─── */
let deferredPrompt = null;
const installEl = $('#installPopup');
function showInstall() { if (!isStandalone() && !sessionStorage.getItem('sv_install_dismissed')) setTimeout(() => installEl.classList.add('show'), 1500); }
function dismissInstall() { try { sessionStorage.setItem('sv_install_dismissed', '1'); } catch { /* ignore */ } installEl.classList.remove('show'); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; showInstall(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; installEl.classList.remove('show'); toast('StreamVault installed 🎉'); if (state.tab === 'settings') renderView(); });
async function handleInstall() {
  if (isStandalone()) { toast('StreamVault is already running as an installed app'); return; }
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') { deferredPrompt = null; dismissInstall(); }
  } else if (isIOS()) { toast('Tap the Share button in Safari, then “Add to Home Screen”.', { ms: 7000 }); dismissInstall(); }
  else { toast('Open your browser menu and choose “Install app” or “Add to Home screen”.', { ms: 7000 }); dismissInstall(); }
}
if (isIOS() && !isStandalone()) showInstall();

/* ─── Boot ─── */
setTab(tabFromHash());
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('SW registration failed', err)));
}
