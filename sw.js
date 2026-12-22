// sdr-fusion service worker: an offline app shell for the BROWSER edition (static files on https or localhost).
// Docs: docs/PWA.md. Tests: tests/web/sw.test.js.
//
// What it does
//   * install:  keeps the exact list of shell files (SDR_SHELL) in a cache named after the build ("sdr-<hash>").
//   * fetch:    the page itself (index.html) is network-first, so a deploy is seen at the next open (the network is asked with
//               revalidation; offline, or after 4 s of silence, or on a 404/5xx, the saved copy is used).
//               Every other shell file is cache-first: they are all addressed as name?v=<hash>, so a URL never changes its content.
//               Everything else (the API, the audio stream, recordings, other sites, anything that is not a GET) is NOT touched.
//   * update:   a new build installs next to the running one and WAITS. It takes over only when the page asks for it
//               ({type: 'SKIP_WAITING'}, sent when the person clicks "Reload", never in the middle of a job) or when every
//               tab of the old build is closed. The old cache is deleted when the new worker activates.
//
// build-web.sh stamps the two placeholders below (the content hash that also versions every ?v= URL, and the file list).
// A copy that was not stamped (the native server's copy, a source checkout) is inert and removes itself.
'use strict';

const SDR_BUILD = '4a5b0383e8';
const SDR_SHELL = ["adsb.js?v=4a5b0383e8","airports.js?v=4a5b0383e8","ais.js?v=4a5b0383e8","almanac.css?v=4a5b0383e8","almanac.js?v=4a5b0383e8","analyse.js?v=4a5b0383e8","app.js?v=4a5b0383e8","apple-touch-icon.png","aprs.js?v=4a5b0383e8","apt.js?v=4a5b0383e8","astro.js?v=4a5b0383e8","audio.js?v=4a5b0383e8","avstat.js?v=4a5b0383e8","band.js?v=4a5b0383e8","beacon.js?v=4a5b0383e8","browser.js?v=4a5b0383e8","calibrate.js?v=4a5b0383e8","cells.js?v=4a5b0383e8","cellsx.css?v=4a5b0383e8","census.js?v=4a5b0383e8","dab.js?v=4a5b0383e8","ext.js?v=4a5b0383e8","hooks.js?v=4a5b0383e8","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","icons.js?v=4a5b0383e8","index.html","lband.js?v=4a5b0383e8","learn.js?v=4a5b0383e8","lrpt.js?v=4a5b0383e8","manifest.webmanifest","map.js?v=4a5b0383e8","mapctl.css?v=4a5b0383e8","mode.js?v=4a5b0383e8","modes.js?v=4a5b0383e8","more.js?v=4a5b0383e8","nav.js?v=4a5b0383e8","pwa.js?v=4a5b0383e8","radio.js?v=4a5b0383e8","rds.js?v=4a5b0383e8","record.js?v=4a5b0383e8","retro.js?v=4a5b0383e8","sat.js?v=4a5b0383e8","satauto.js?v=4a5b0383e8","satdata.js?v=4a5b0383e8","sdk.js?v=4a5b0383e8","sdr.wasm?v=4a5b0383e8","sensors.js?v=4a5b0383e8","sensors2.js?v=4a5b0383e8","sonde.js?v=4a5b0383e8","sstv.js?v=4a5b0383e8","strings.js?v=4a5b0383e8","stt.js?v=4a5b0383e8","style.css?v=4a5b0383e8","survey.css?v=4a5b0383e8","survey.js?v=4a5b0383e8","today.css?v=4a5b0383e8","today.js?v=4a5b0383e8","tpms.js?v=4a5b0383e8","ui.js?v=4a5b0383e8","units.js?v=4a5b0383e8","vdl2.js?v=4a5b0383e8","visual.js?v=4a5b0383e8","walkie.js?v=4a5b0383e8","wasm_exec.js?v=4a5b0383e8","weather.js?v=4a5b0383e8"];
const SDR_LIVE = SDR_BUILD.slice(0, 2) !== '@@';
const SDR_CACHE = 'sdr-' + SDR_BUILD;
const SDR_NAV_TIMEOUT_MS = 4000;

// Where this worker lives, as absolute URLs (the site may sit under a path, like /sdr-fusion-web/ on GitHub Pages).
function sdrScopeUrl() { return new URL(self.registration.scope); }
function sdrIndexUrl() { return new URL('index.html', self.registration.scope).href; }

// What to do with a request: 'nav' (the page), 'shell' (a saved file), 'pass' (not ours: the browser handles it as usual).
function sdrRoute(req) {
  if (req.method !== 'GET') return 'pass';
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return 'pass';
  const scope = sdrScopeUrl().pathname;
  if (url.pathname.indexOf(scope) !== 0) return 'pass';
  const rel = url.pathname.slice(scope.length);
  // live data is never saved: the API, the audio stream, event streams, recordings, ranges
  if (/(^|\/)(api|rec)\//.test(rel) || /(^|\/)audio$/.test(rel)) return 'pass';
  const h = req.headers && req.headers.get ? req.headers : { get: () => null };
  if (h.get('range') || /event-stream/.test(h.get('accept') || '')) return 'pass';
  if (req.mode === 'navigate' || req.destination === 'document') return rel === '' || rel === 'index.html' ? 'nav' : 'pass';
  const key = rel + url.search;
  return key !== 'index.html' && SDR_SHELL.indexOf(key) >= 0 ? 'shell' : 'pass';
}

function sdrRace(p, ms) {
  p.catch(() => {}); // a late answer after the timeout must not become an unhandled rejection
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

// index.html: network first, saved copy as the fallback. The saved copy is never replaced from here: it belongs to this
// build's other files, so a newer index.html must not be mixed with an older cache (the new worker saves its own set).
async function sdrNavigate(req) {
  const cache = await caches.open(SDR_CACHE);
  const saved = await cache.match(sdrIndexUrl(), { ignoreVary: true });
  let net;
  try {
    const p = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' });
    net = saved ? await sdrRace(p, SDR_NAV_TIMEOUT_MS) : await p;
  } catch (e) {
    if (saved) return saved;
    throw e;
  }
  if (net.ok || net.type === 'opaqueredirect' || !saved) return net;
  return saved; // the host answered with an error page while a good copy exists
}

// A shell file: saved copy first (same URL, ?v= included), the network only when it is missing (and then it is saved).
async function sdrShell(req) {
  const cache = await caches.open(SDR_CACHE);
  const hit = await cache.match(req.url, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') { try { await cache.put(req.url, res.clone()); } catch (_) { /* quota: serve it anyway */ } }
  return res;
}

async function sdrInstall() {
  const cache = await caches.open(SDR_CACHE);
  try {
    await Promise.all(SDR_SHELL.map(async (key) => {
      const url = new URL(key, self.registration.scope).href;
      // a ?v= URL names its content, so the browser's own copy is as good as a new one (and saves a second 20 MB download of the
      // engine on the first visit); the other files are asked for again
      const res = await fetch(url, { cache: /[?&]v=/.test(key) ? 'default' : 'reload' });
      if (!res.ok) throw new Error(key + ': HTTP ' + res.status);
      if (key === 'index.html' && (await res.clone().text()).indexOf('v=' + SDR_BUILD) < 0) {
        throw new Error('index.html is not the page of build ' + SDR_BUILD + ' (an older copy was served)');
      }
      await cache.put(url, res);
    }));
  } catch (e) {
    await caches.delete(SDR_CACHE); // never leave half a shell behind
    throw e;
  }
}

async function sdrActivate() {
  const keys = await caches.keys();
  if (!SDR_LIVE) { // not a published build: leave nothing behind
    await Promise.all(keys.filter((k) => k.indexOf('sdr-') === 0).map((k) => caches.delete(k)));
    await self.registration.unregister();
    return;
  }
  await Promise.all(keys.filter((k) => k.indexOf('sdr-') === 0 && k !== SDR_CACHE).map((k) => caches.delete(k)));
  await self.clients.claim();
}

self.addEventListener('install', (event) => {
  if (!SDR_LIVE) { self.skipWaiting(); return; } // let it activate, so that it can remove itself
  event.waitUntil(sdrInstall()); // no skipWaiting here: a running page keeps the build it started with
});

self.addEventListener('activate', (event) => { event.waitUntil(sdrActivate()); });

self.addEventListener('fetch', (event) => {
  if (!SDR_LIVE) return;
  const kind = sdrRoute(event.request);
  if (kind === 'nav') event.respondWith(sdrNavigate(event.request));
  else if (kind === 'shell') event.respondWith(sdrShell(event.request));
});

// The page talks to a waiting worker through these two messages.
self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  else if (d.type === 'VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({ build: SDR_BUILD, live: SDR_LIVE });
});
