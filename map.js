// Map view (More > Map) and the reusable MapView.attach(containerEl, {layers}): one slippy map for ADS-B aircraft, APRS stations,
// radiosondes, AIS ships, the selected satellite pass, this receiver, range rings and the long-term flight-path heat map.
// No map library: the engine below draws OpenStreetMap raster tiles (or, offline, the coastline outline served by
// /api/map/coast) on a <canvas>. Everything from the air (callsigns, names, comments) is only ever drawn on the canvas or put in
// the page with textContent. See docs/MAP.md.
'use strict';

addStrings({
  'more.map': 'Map',
  'map.h': 'Map',
  'map.layers.h': 'Map layers',
  'map.layer.aircraft': 'Aircraft',
  'map.layer.aprs': 'APRS stations',
  'map.layer.sonde': 'Radiosondes',
  'map.layer.ais': 'Ships (AIS)',
  'map.layer.sat': 'Satellite',
  'map.layer.me': 'This receiver',
  'map.layer.rings': 'Range rings',
  'map.layer.heat': 'Flight-path history',
  'map.canvas': 'Map. Drag to move, scroll or pinch to zoom, arrow keys to move, plus and minus to zoom.',
  'map.zoomin': 'Zoom in',
  'map.zoomout': 'Zoom out',
  'map.me': 'Centre on my receiver',
  'map.me.none': 'The receiver position is not set yet. Set it on the ADS-B tab, in the Coverage card (My latitude and longitude, or Use my location).',
  'map.offline': 'Offline',
  'map.offline.title': 'Offline: no map tiles are requested, a coastline outline is drawn instead.',
  'map.attr': '© OpenStreetMap contributors',
  'map.attr.ne': 'Coastlines: Natural Earth',
  'map.tiles.down': 'Map tiles cannot be loaded (no internet?). Showing the coastline instead; tiles are tried again in a minute.',
  'map.tiles.off': 'Offline: showing the coastline outline only.',
  'map.privacy': 'Map tiles come from tile.openstreetmap.org: that server sees your internet address and the area you look at. Turn Offline on to avoid that.',
  'map.empty': 'Nothing to show on the map yet. Start ADS-B, APRS, radiosonde or AIS to see objects here.',
  'map.scale.nm': '{0} nm',
  'map.scale.km': '{0} km',
  'map.scale.m': '{0} m',
  'map.ring': '{0}',
  'map.close': 'Close',
  'map.i.aircraft': 'Aircraft {0}',
  'map.i.aprs': 'APRS station {0}',
  'map.i.sonde': 'Radiosonde {0}',
  'map.i.ais': 'Ship {0}',
  'map.i.sat': 'Satellite {0}',
  'map.i.me': 'This receiver',
  'map.i.burst': 'Burst point of {0}',
  'map.i.landing': 'Landing estimate for {0}',
  'map.f.pos': 'Position',
  'map.f.alt': 'Altitude',
  'map.f.speed': 'Speed',
  'map.f.course': 'Course',
  'map.f.vrate': 'Climb rate',
  'map.f.callsign': 'Callsign',
  'map.f.origin': 'Origin',
  'map.f.squawk': 'Squawk',
  'map.f.emerg': 'Emergency',
  'map.f.type': 'Packet type',
  'map.f.path': 'Last path',
  'map.f.comment': 'Comment',
  'map.f.name': 'Name',
  'map.f.shiptype': 'Type',
  'map.f.dest': 'Destination',
  'map.f.state': 'State',
  'map.f.freq': 'Frequency',
  'map.f.batt': 'Battery',
  'map.f.max': 'Highest point',
  'map.f.el': 'Elevation',
  'map.f.range': 'Distance from receiver',
  'map.f.last': 'Last heard',
  'map.f.basis': 'Basis',
  'map.f.in': 'Time to ground',
  'map.f.dash': '–',
  'map.sonde.state.ascending': 'rising',
  'map.sonde.state.descending': 'falling',
  'map.sonde.state.level': 'level',
  'map.ago.s': '{0} s ago',
  'map.ago.m': '{0} min ago',
  'map.ago.h': '{0} h ago',
  'map.landing.basis': 'rough guess: straight line at the last speed and sink rate, ground taken as 0 m',
  'map.burst.basis': 'highest altitude seen in the track',
  'map.heat.h': 'Flight-path history',
  'map.heat.help': 'Every aircraft position the receiver decodes is counted in cells of about 1 km, once per aircraft and minute, and kept per day and height band. The brighter a cell, the more often aircraft were seen there: your own flight corridors. The first real positions only exist after ADS-B has run with a position decoded.',
  'map.heat.alt': 'Height',
  'map.heat.alt.all': 'All heights',
  'map.heat.alt.low': 'Below {0}',
  'map.heat.alt.mid': '{0} to {1}',
  'map.heat.alt.high': 'Above {0}',
  'map.heat.alt.unknown': 'Height not known',
  'map.heat.period': 'Period',
  'map.heat.p.1': 'Last day',
  'map.heat.p.7': 'Last 7 days',
  'map.heat.p.30': 'Last 30 days',
  'map.heat.p.0': 'All time',
  'map.heat.legend': 'Times an aircraft was seen in a cell (log scale)',
  'map.heat.cell': 'One cell is about {0} by {1}.',
  'map.heat.showing': '{0} cells, {1} hits in view. {2}',
  'map.heat.coarse': 'Cells are grouped for this zoom.',
  'map.heat.empty': 'No positions in this view, height band and period.',
  'map.heat.off': 'Switch on the layer "Flight-path history" to draw it on the map.',
  'map.heat.stats': '{0} positions of {1} aircraft on {2} days (since {3}).',
  'map.heat.stats.none': 'No history yet.',
  'map.heat.where': 'Saved in {0}.',
  'map.heat.mem': 'Not saved to disk: the history is lost when the program ends.',
  'map.heat.err': 'History is not available: {0}',
  'map.heat.csv': 'Export CSV',
  'map.heat.geojson': 'Export GeoJSON',
  'map.heat.clear': 'Clear history...',
  'map.heat.confirm': 'Delete the whole flight-path history ({0} positions on {1} days)? This cannot be undone.',
  'map.heat.cleared': 'History cleared.',
  'map.heat.clearing': 'Clearing...',
});

// ======================================================================================================================
// Pure maths (no DOM): Web Mercator as used by every slippy map (256 pixel tiles), distances, scale bar, colours, estimates.
// Tested in tests/web/map.test.js against published values and known positions.
// ======================================================================================================================
const MapMath = (() => {
  const TILE = 256, MAX_LAT = 85.0511287798066, M_PER_PX_Z0 = 156543.03392804097, R_KM = 6371.0088;
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clampLat = (lat) => clamp(lat, -MAX_LAT, MAX_LAT);
  const wrapLon = (lon) => ((lon + 180) % 360 + 360) % 360 - 180;
  const world = (z) => TILE * Math.pow(2, z);
  const lonToX = (lon, z) => (lon + 180) / 360 * world(z);
  const latToY = (lat, z) => {
    const s = Math.sin(rad(clampLat(lat)));
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world(z);
  };
  const xToLon = (x, z) => x / world(z) * 360 - 180;
  const yToLat = (y, z) => deg(Math.atan(Math.sinh(Math.PI - 2 * Math.PI * y / world(z))));
  // The tile that holds a position at an integer zoom, and the pixel inside that tile (0..256).
  const tileOf = (lon, lat, z) => {
    const X = lonToX(lon, z), Y = latToY(lat, z);
    const n = Math.pow(2, z), x = clamp(Math.floor(X / TILE), 0, n - 1), y = clamp(Math.floor(Y / TILE), 0, n - 1); // the edges (lon 180, the poles) belong to the last tile
    return { x, y, px: X - x * TILE, py: Y - y * TILE };
  };
  const metersPerPixel = (lat, z) => M_PER_PX_Z0 * Math.cos(rad(lat)) / Math.pow(2, z);

  // A projector for one view {lat, lon, zoom, w, h}: geographic position <-> canvas pixel. Longitudes wrap, so an object near
  // 180 degrees is drawn on the side of the view it is nearest to.
  const projector = (v) => {
    const W = world(v.zoom), cx = lonToX(v.lon, v.zoom), cy = latToY(v.lat, v.zoom), hw = v.w / 2, hh = v.h / 2;
    return {
      W,
      x(lon) { let dx = lonToX(lon, v.zoom) - cx; dx -= W * Math.round(dx / W); return hw + dx; },
      y(lat) { return hh + latToY(lat, v.zoom) - cy; },
      inv(px, py) { return { lat: yToLat(clamp(cy + py - hh, 0, W), v.zoom), lon: xToLon(cx + px - hw, v.zoom) }; },
    };
  };

  // The geographic box a view shows: {west, south, east, north}; west < -180 or east > 180 when it reaches past the date line.
  const viewBox = (v) => {
    const p = projector(v), a = p.inv(0, 0), b = p.inv(v.w, v.h);
    return { west: a.lon, east: b.lon, north: a.lat, south: b.lat };
  };

  // Which tiles cover a view. The tile level is the zoom rounded to a whole number; the tiles are scaled by the fraction.
  const visibleTiles = (v, maxTiles) => {
    const tz = clamp(Math.round(v.zoom), 0, 19), sf = Math.pow(2, v.zoom - tz), n = Math.pow(2, tz);
    const cx = lonToX(v.lon, tz), cy = latToY(v.lat, tz), hw = v.w / 2 / sf, hh = v.h / 2 / sf;
    const x0 = Math.floor((cx - hw) / TILE), x1 = Math.max(x0, Math.ceil((cx + hw) / TILE) - 1); // the right edge is exclusive: no tile that starts exactly there
    const y0 = Math.max(0, Math.floor((cy - hh) / TILE)), y1 = Math.min(n - 1, Math.max(y0, Math.ceil((cy + hh) / TILE) - 1));
    const out = [];
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (out.length >= (maxTiles || 120)) return { z: tz, size: TILE * sf, tiles: out };
        out.push({ z: tz, x: ((tx % n) + n) % n, y: ty, sx: v.w / 2 + (tx * TILE - cx) * sf, sy: v.h / 2 + (ty * TILE - cy) * sf, d: Math.hypot(tx * TILE + TILE / 2 - cx, ty * TILE + TILE / 2 - cy) });
      }
    }
    return { z: tz, size: TILE * sf, tiles: out };
  };

  const tileUrl = (z, x, y) => 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';

  // Great circle distance in km, initial bearing in degrees, and the point reached after a distance on a bearing.
  const distKm = (lat1, lon1, lat2, lon2) => {
    const p1 = rad(lat1), p2 = rad(lat2), dp = p2 - p1, dl = rad(lon2 - lon1);
    const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  };
  const bearing = (lat1, lon1, lat2, lon2) => {
    const p1 = rad(lat1), p2 = rad(lat2), dl = rad(lon2 - lon1);
    return (deg(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl))) + 360) % 360;
  };
  const destination = (lat, lon, brg, km) => {
    const p = rad(lat), l = rad(lon), b = rad(brg), d = km / R_KM;
    const p2 = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b));
    const l2 = l + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(p2));
    return { lat: deg(p2), lon: wrapLon(deg(l2)) };
  };
  // A circle of radius km around a position as a list of {lat, lon}, closed (first point repeated).
  const ring = (lat, lon, km, n) => {
    const out = [];
    n = n || 96;
    for (let i = 0; i <= n; i++) out.push(destination(lat, lon, 360 * i / n, km));
    return out;
  };
  // Horizon distance (km) of a satellite at a height in km: the radius of the area it can see (elevation 0).
  const horizonKm = (altKm) => R_KM * Math.acos(R_KM / (R_KM + Math.max(0, altKm)));

  // 1, 2 or 5 times a power of ten that is not larger than x (x > 0).
  const nice = (x) => {
    const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p;
    return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p;
  };
  // The scale bar for a view: unit 'nm' for the aviation choice, else km (m below 1 km). Returns {px, value, unit}.
  const scaleBar = (lat, zoom, maxPx, mode) => {
    const mpp = metersPerPixel(lat, zoom), maxM = mpp * maxPx;
    let unitM = 1, unit = 'm';
    if (mode === 'aviation') { unitM = 1852; unit = 'nm'; } else if (maxM >= 1000) { unitM = 1000; unit = 'km'; }
    const value = nice(maxM / unitM);
    return { px: value * unitM / mpp, value: Math.round(value * 1000) / 1000, unit };
  };

  // Heat map colour: counts on a log scale. u in 0..1 -> [r, g, b].
  const RAMP = [[0, [70, 20, 130]], [0.25, [40, 90, 210]], [0.5, [0, 200, 190]], [0.7, [130, 225, 60]], [0.85, [255, 220, 40]], [1, [255, 70, 40]]];
  const heatT = (n, max) => (n <= 0 || max <= 0 ? 0 : clamp(Math.log(1 + n) / Math.log(1 + max), 0, 1));
  const heatRgb = (u) => {
    u = clamp(u, 0, 1);
    for (let i = 1; i < RAMP.length; i++) {
      if (u <= RAMP[i][0]) {
        const a = RAMP[i - 1], b = RAMP[i], f = (u - a[0]) / (b[0] - a[0]);
        return a[1].map((c, k) => Math.round(c + (b[1][k] - c) * f));
      }
    }
    return RAMP[RAMP.length - 1][1].slice();
  };
  // Counts to label on the legend: 1, 10, 100, ... up to max, and max itself.
  const legendTicks = (max) => {
    const out = [];
    for (let v = 1; v <= max; v *= 10) out.push(v);
    if (max > 0 && out[out.length - 1] !== max) out.push(max);
    return out;
  };

  // Thin burst/landing helpers for a radiosonde track [{t (ms), lat, lon, alt (m)}] in time order.
  const burstPoint = (track) => {
    if (!track || track.length < 3) return null;
    let hi = 0;
    track.forEach((p, i) => { if (p.alt > track[hi].alt) hi = i; });
    const last = track[track.length - 1];
    return hi < track.length - 1 && track[hi].alt - last.alt >= 500 ? track[hi] : null;
  };
  // A rough landing estimate: carry on in a straight line at the speed over the ground and the sink rate of the last minute.
  // Returns {lat, lon, seconds} or null (not falling, or too little track). The ground is taken as 0 m.
  const landingEstimate = (track) => {
    if (!track || track.length < 3) return null;
    const last = track[track.length - 1];
    let first = track[0];
    for (let i = track.length - 2; i >= 0; i--) { first = track[i]; if (last.t - track[i].t >= 60000) break; }
    const dt = (last.t - first.t) / 1000;
    if (dt < 20) return null;
    const vz = (last.alt - first.alt) / dt;
    if (!(vz <= -1)) return null;
    if (last.alt <= 50) return { lat: last.lat, lon: last.lon, seconds: 0 };
    const sec = Math.min(last.alt / -vz, 3 * 3600);
    return { lat: clamp(last.lat + (last.lat - first.lat) / dt * sec, -90, 90), lon: wrapLon(last.lon + (last.lon - first.lon) / dt * sec), seconds: sec };
  };

  // The lines of /api/map/coast as degrees: [{k, lon: [], lat: [], minLon, maxLon, minLat, maxLat}].
  const decodeCoast = (j) => {
    const out = [], u = j && j.unit > 0 ? j.unit : 0.01;
    if (!j || !Array.isArray(j.lines)) return out;
    for (const l of j.lines) {
      const p = l && l.p;
      if (!Array.isArray(p) || p.length < 4 || p.length % 2) continue;
      const lon = [], lat = [];
      let x = 0, y = 0;
      for (let i = 0; i < p.length; i += 2) {
        x += p[i]; y += p[i + 1];
        lon.push(x * u); lat.push(y * u);
      }
      out.push({ k: l.k | 0, lon, lat, minLon: Math.min(...lon), maxLon: Math.max(...lon), minLat: Math.min(...lat), maxLat: Math.max(...lat) });
    }
    return out;
  };

  // A step for graticule lines (degrees) that keeps them at least minPx apart.
  const graticuleStep = (zoom, minPx) => {
    const pxPerDeg = world(zoom) / 360;
    return [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 45, 90].find((s) => s * pxPerDeg >= minPx) || 90;
  };

  return { TILE, MAX_LAT, M_PER_PX_Z0, clamp, clampLat, wrapLon, world, lonToX, latToY, xToLon, yToLat, tileOf, metersPerPixel, projector, viewBox,
    visibleTiles, tileUrl, distKm, bearing, destination, ring, horizonKm, nice, scaleBar, heatT, heatRgb, legendTicks, burstPoint, landingEstimate, decodeCoast, graticuleStep };
})();

// ======================================================================================================================
// Tile cache: OpenStreetMap raster tiles as images. At most MAP_TILE_CAP tiles in memory, at most MAP_TILE_INFLIGHT requests at once,
// nothing is fetched that is not on screen (no prefetching), and after repeated failures requests stop for a minute.
// ======================================================================================================================
const MAP_TILE_CAP = 256, MAP_TILE_INFLIGHT = 6, MAP_TILE_RETRY_MS = 30000, MAP_TILE_DOWN_MS = 60000, MAP_TILE_FAILS = 4, MAP_TILE_TIMEOUT_MS = 20000;

function mapTileCache(opts) {
  opts = opts || {};
  const cap = opts.cap || MAP_TILE_CAP, maxFlight = opts.inflight || MAP_TILE_INFLIGHT;
  const make = opts.makeImage || (() => new Image());
  const now = opts.now || (() => Date.now());
  const onChange = opts.onChange || (() => {});
  const cache = new Map();
  const st = { inflight: 0, fails: 0, downUntil: 0, requests: 0, loaded: 0 };
  const key = (z, x, y) => z + '/' + x + '/' + y;
  const touch = (k, e) => { cache.delete(k); cache.set(k, e); };
  return {
    st,
    size: () => cache.size,
    // a loaded tile or undefined (does not start a request)
    peek(z, x, y) {
      const k = key(z, x, y), e = cache.get(k);
      if (e && e.state === 'ok') { touch(k, e); return e; }
      return undefined;
    },
    // 'ok', or 'down' while requests are paused after failures (or the browser says it is offline)
    status() {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'down';
      return st.downUntil && now() < st.downUntil ? 'down' : 'ok';
    },
    // Start loading a tile if allowed. Returns true when a request was started.
    request(z, x, y) {
      const k = key(z, x, y), tm = now();
      const old = cache.get(k);
      if (old && (old.state !== 'err' || tm - old.failAt < MAP_TILE_RETRY_MS)) return false;
      if (this.status() === 'down') return false;
      const probing = st.downUntil !== 0; // the pause is over: one request finds out whether the network is back
      if (st.inflight >= (probing ? 1 : maxFlight)) return false;
      const e = { key: k, state: 'loading', img: null, failAt: 0 };
      let img;
      try { img = make(); } catch (_) { return false; }
      e.img = img;
      st.inflight++; st.requests++;
      touch(k, e);
      while (cache.size > cap) cache.delete(cache.keys().next().value); // the least recently used tile goes
      let to = null;
      const done = (ok) => {
        clearTimeout(to);
        img.onload = img.onerror = null;
        st.inflight = Math.max(0, st.inflight - 1);
        if (ok) { e.state = 'ok'; st.fails = 0; st.downUntil = 0; st.loaded++; } else {
          e.state = 'err'; e.failAt = now(); e.img = null;
          if (++st.fails >= MAP_TILE_FAILS || st.downUntil) st.downUntil = now() + MAP_TILE_DOWN_MS;
        }
        if (cache.get(k) === e) onChange();
      };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      to = setTimeout(() => { if (e.state === 'loading') { done(false); try { img.src = ''; } catch (_) { /* ignore */ } } }, opts.timeoutMs || MAP_TILE_TIMEOUT_MS); // a hanging connection must not hold a slot for ever
      try { img.decoding = 'async'; img.alt = ''; img.src = MapMath.tileUrl(z, x, y); } catch (_) { done(false); }
      return true;
    },
    clear() { cache.clear(); },
  };
}

// ======================================================================================================================
// Shared data and polling. One poller for all map views: only while a view is on screen and the page is visible, one request per
// source at a time (a slow answer is waited for, never stacked), errors slow the source down, hidden = in-flight requests aborted.
// ======================================================================================================================
const MAP_MAX_TRAIL = 120;

function mapGet(path, signal) {
  return fetch('/api/' + path, { signal, cache: 'no-store' }).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });
}

const mapNum = (v) => typeof v === 'number' && Number.isFinite(v);
const mapHasPos = (o) => !!o && mapNum(o.lat) && mapNum(o.lon) && Math.abs(o.lat) <= 90 && Math.abs(o.lon) <= 180;

const MapData = {
  views: new Set(),
  air: new Map(), trails: new Map(), aprs: new Map(), sonde: new Map(), ais: new Map(),
  home: { set: false, lat: 0, lon: 0 },
  sat: { pass: null, now: null, track: null, trackKey: '' },
  version: 0,
  timer: null,
  hidden: false,
  src: {},
  fetchCount: 0, // requests started (the tests look at it)

  // the poll sources: layer = which layer needs it, every = ms between requests
  defs: {
    adsb: { layers: ['aircraft'], every: 1500, path: () => 'adsb/aircraft', apply: (j) => MapData.setAircraft(j.aircraft || []) },
    aprs: { layers: ['aprs'], every: 2500, path: () => 'aprs/stations', apply: (j) => MapData.setStations(j.stations || []) },
    sonde: { layers: ['sonde'], every: 2500, path: () => 'sonde/list?track=1', apply: (j) => MapData.setSondes(j.sondes || []) },
    ais: { layers: ['ais'], every: 2500, path: () => 'ais/vessels', apply: (j) => MapData.setVessels(j.vessels || []) },
    home: { layers: ['me', 'rings', 'sat'], every: 30000, path: () => 'home', apply: (j) => MapData.setHome(j) },
    satnow: { layers: ['sat'], every: 2000, path: () => MapData.satNowPath(), apply: (j) => MapData.setSatNow(j), skip: () => !MapData.satPass() },
    sattrack: { layers: ['sat'], every: 20000, path: () => MapData.satTrackPath(), apply: (j) => MapData.setSatTrack(j), skip: () => !MapData.satPass() || MapData.sat.trackKey === MapData.satKey() },
  },

  setHome(j) {
    if (j && j.set && mapNum(j.lat) && mapNum(j.lon)) this.home = { set: true, lat: j.lat, lon: j.lon };
    else this.home = { set: false, lat: 0, lon: 0 };
  },

  setAircraft(list) {
    const seen = new Set(), keep = new Map();
    for (const a of list) {
      if (!a || !a.icao) continue;
      seen.add(a.icao);
      keep.set(a.icao, a);
      if (mapHasPos(a)) this.trailPush(a.icao, a.lat, a.lon, Date.parse(a.last) || Date.now());
    }
    this.air = keep;
    for (const k of [...this.trails.keys()]) if (!seen.has(k)) this.trails.delete(k);
  },
  trailPush(id, lat, lon, t) {
    let tr = this.trails.get(id);
    if (!tr) { tr = []; this.trails.set(id, tr); }
    const l = tr[tr.length - 1];
    if (l && l.lat === lat && l.lon === lon) return;
    tr.push({ lat, lon, t });
    if (tr.length > MAP_MAX_TRAIL) tr.splice(0, tr.length - MAP_MAX_TRAIL);
  },
  setStations(list) {
    const m = new Map();
    for (const s of list) if (s && s.call) m.set(s.call, s);
    this.aprs = m;
  },
  setVessels(list) {
    const m = new Map();
    for (const v of list) if (v && v.mmsi !== undefined) m.set(String(v.mmsi), v);
    this.ais = m;
  },
  setSondes(list) {
    const m = new Map();
    for (const s of list) {
      if (!s || !s.serial) continue;
      const track = (s.track || []).map((p) => ({ t: Date.parse(p.t) || 0, lat: p.lat, lon: p.lon, alt: p.alt_m })).filter((p) => mapHasPos(p) && mapNum(p.alt));
      const o = Object.assign({}, s, { _track: track });
      o._burst = MapMath.burstPoint(track);
      o._landing = s.state === 'descending' || o._burst ? MapMath.landingEstimate(track) : null;
      m.set(s.serial, o);
    }
    this.sonde = m;
  },

  // ---- the satellite pass chosen on the Satellites tab (SAT.sel in sat.js) ----
  satPass() { return typeof SAT !== 'undefined' && SAT && SAT.sel && SAT.sel.norad_id ? SAT.sel : null; },
  satKey() { const p = this.satPass(); return p ? p.norad_id + '@' + p.aos : ''; },
  satObs() { return 'lat=' + (this.home.set ? this.home.lat : 0) + '&lon=' + (this.home.set ? this.home.lon : 0); }, // the sub-satellite point does not depend on the observer
  satNowPath() { const p = this.satPass(); return 'sat/now?sat=' + (p ? p.norad_id : 0) + '&' + this.satObs(); },
  satTrackPath() {
    const p = this.satPass();
    const from = Math.floor((Date.parse(p.aos) - 30000) / 1000), to = Math.ceil((Date.parse(p.los) + 30000) / 1000);
    return 'sat/track?sat=' + p.norad_id + '&' + this.satObs() + '&from=' + from + '&to=' + to + '&step=' + Math.max(2, Math.ceil((to - from) / 400));
  },
  setSatNow(j) {
    const p = this.satPass();
    this.sat.now = j && j.look && mapNum(j.look.sub_lat_deg) && mapNum(j.look.sub_lon_deg) && p
      ? { norad: p.norad_id, name: j.name || p.name || String(p.norad_id), lat: j.look.sub_lat_deg, lon: j.look.sub_lon_deg, altKm: j.look.alt_km, el: j.look.el_deg, up: !!j.above_horizon, t: j.look.t } : null;
  },
  setSatTrack(j) {
    this.sat.trackKey = this.satKey();
    this.sat.track = ((j && j.points) || []).filter((p) => mapNum(p.sub_lat_deg) && mapNum(p.sub_lon_deg)).map((p) => ({ lat: p.sub_lat_deg, lon: p.sub_lon_deg }));
  },

  // ---- polling ----
  shown() { return [...this.views].filter((v) => v.isShown()); },
  needed(name, shown) { return this.defs[name].layers.some((l) => shown.some((v) => v.layers[l])); },
  abortAll() { for (const s of Object.values(this.src)) if (s.ctl) { try { s.ctl.abort(); } catch (_) { /* ignore */ } s.ctl = null; } },

  // One pass of the poller (the timer calls it twice a second; the tests call it with a clock of their own).
  tick(now) {
    const shown = this.shown();
    if (!shown.length || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) { this.abortAll(); MapHeat.abort(); MapCoast.abort(); return 0; }
    let started = 0;
    shown.forEach((v) => { try { if (v.tick) v.tick(now); } catch (e) { console.error(e); } });
    for (const name of Object.keys(this.defs)) {
      const d = this.defs[name], s = this.src[name] || (this.src[name] = { ctl: null, next: 0, err: 0 });
      if (s.ctl || now < s.next || !this.needed(name, shown) || (d.skip && d.skip())) continue;
      this.run(name, d, s, now);
      started++;
    }
    return started;
  },
  run(name, d, s, now) {
    let ctl = null;
    try { ctl = new AbortController(); } catch (_) { /* old browser: no abort */ }
    s.ctl = ctl || {};
    s.next = now + d.every;
    this.fetchCount++;
    let p;
    try { p = mapGet(d.path(), ctl ? ctl.signal : undefined); } catch (_) { p = Promise.reject(new Error('request')); }
    p.then((j) => { s.err = 0; d.apply(j); this.version++; })
      .catch((e) => {
        if (e && e.name === 'AbortError') return; // we stopped it ourselves: not an error
        s.err = Math.min(s.err + 1, 4);
        s.next = Date.now() + d.every * Math.pow(2, s.err); // slow down while the server does not answer
      })
      .then(() => { s.ctl = null; this.views.forEach((v) => v.invalidate()); });
  },
  startTimer() {
    if (this.timer) return;
    const loop = () => {
      this.timer = null;
      if (!this.views.size) return;
      try { this.tick(Date.now()); } catch (e) { console.error(e); }
      this.timer = setTimeout(loop, this.shown().length ? 500 : 1000);
    };
    this.timer = setTimeout(loop, 0);
  },
  add(v) { this.views.add(v); this.startTimer(); },
  remove(v) {
    this.views.delete(v);
    if (!this.views.size) { this.abortAll(); clearTimeout(this.timer); this.timer = null; }
  },
  wake() { if (this.views.size) this.tick(Date.now()); }, // the page became visible again: refresh now
};

// SSE events from the decoders keep the picture current between two polls. The handlers that the tables already have
// (adsb.js, aprs.js, sonde.js, ais.js) are chained, not replaced.
function mapChain(name, fn) {
  const prev = SDR.onEvent[name];
  SDR.onEvent[name] = (m) => {
    if (prev) prev(m);
    try { fn(m); } catch (e) { console.error(e); }
  };
}

function mapThrottle(fn, ms) {
  let timer = null;
  return () => { if (timer) return; timer = setTimeout(() => { timer = null; fn(); }, ms); };
}

function mapInvalidateAll() { MapData.views.forEach((v) => v.invalidate()); }

function mapHookEvents() {
  const redraw = mapThrottle(mapInvalidateAll, 400);
  const live = () => MapData.shown().length > 0; // nothing is stored while no map is on screen
  mapChain('adsb', (m) => {
    if (!live() || !m || !m.aircraft || !m.aircraft.icao) return;
    const a = m.aircraft;
    MapData.air.set(a.icao, a);
    if (mapHasPos(a)) MapData.trailPush(a.icao, a.lat, a.lon, Date.now());
    redraw();
  });
  mapChain('adsb_clear', () => { MapData.air.clear(); MapData.trails.clear(); redraw(); });
  mapChain('aprs', (m) => { if (live() && m && m.station && m.station.call) { MapData.aprs.set(m.station.call, m.station); redraw(); } });
  mapChain('aprs_clear', () => { MapData.aprs.clear(); redraw(); });
  mapChain('ais', (m) => { if (live() && m && m.vessel && m.vessel.mmsi !== undefined) { MapData.ais.set(String(m.vessel.mmsi), m.vessel); redraw(); } });
  mapChain('ais_clear', () => { MapData.ais.clear(); redraw(); });
  mapChain('sonde_clear', () => { MapData.sonde.clear(); redraw(); });
  mapChain('home', (m) => { MapData.setHome({ set: true, lat: m.lat, lon: m.lon }); redraw(); });
  mapChain('heat_clear', () => { MapHeat.reset(); redraw(); });
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') MapData.abortAll(); else MapData.wake();
    });
  }
}

// ======================================================================================================================
// Coastline outline for the offline mode: one shared copy of /api/map/coast for the area on screen.
// ======================================================================================================================
const MapCoast = {
  data: null, // {box: {west, south, east, north}, z, lines}
  ctl: null, last: 0, fails: 0,
  // Make sure the data covers this view; fetches (at most one request at a time, one a second) when it does not.
  ensure(v, done) {
    const box = MapMath.viewBox(v), z = MapMath.clamp(Math.round(v.zoom), 0, 10), d = this.data;
    const inside = d && d.z === z && box.west >= d.box.west && box.east <= d.box.east && box.south >= d.box.south && box.north <= d.box.north;
    if (inside || this.ctl || Date.now() - this.last < 1000 * Math.pow(2, Math.min(this.fails, 4))) return;
    const mx = (box.east - box.west) * 0.3, my = (box.north - box.south) * 0.3;
    let west = box.west - mx, east = box.east + mx;
    if (east - west >= 300 || west < -180 || east > 180) { west = -180; east = 180; }
    const south = MapMath.clamp(box.south - my, -85.06, 85.06), north = MapMath.clamp(box.north + my, -85.06, 85.06);
    const q = 'map/coast?z=' + z + '&bbox=' + [west, south, east, north].map((x) => x.toFixed(3)).join(',');
    let ctl = null;
    try { ctl = new AbortController(); } catch (_) { /* ignore */ }
    this.ctl = ctl || {};
    this.last = Date.now();
    mapGet(q, ctl ? ctl.signal : undefined).then((j) => {
      this.data = { box: { west, south, east, north }, z, lines: MapMath.decodeCoast(j) };
      this.fails = 0;
    }).catch((e) => { if (!e || e.name !== 'AbortError') this.fails++; }).then(() => { this.ctl = null; done(); });
  },
  abort() { if (this.ctl && this.ctl.abort) { try { this.ctl.abort(); } catch (_) { /* ignore */ } } this.ctl = null; },
};

// ======================================================================================================================
// Flight-path history (the heat layer): settings shared by every map, the data for the view, statistics.
// ======================================================================================================================
const MAP_HEAT_BANDS = ['all', 'low', 'mid', 'high', 'unknown'];
const MAP_HEAT_DAYS = [1, 7, 30, 0];
const MAP_HEAT_REFRESH_MS = 30000;

const MapHeat = {
  alt: 'all', days: 7,
  res: null, resKey: '', resAt: 0, ctl: null, busy: false, timer: null,
  stats: null, statsAt: 0, statsCtl: null, error: '',
  clearing: false,
  load() {
    const a = Store.get('map.heat.alt'), d = Store.get('map.heat.days');
    if (MAP_HEAT_BANDS.includes(a)) this.alt = a;
    if (d !== null && MAP_HEAT_DAYS.includes(parseInt(d, 10))) this.days = parseInt(d, 10);
  },
  save() { Store.set('map.heat.alt', this.alt); Store.set('map.heat.days', String(this.days)); },
  reset() { this.abort(); this.res = null; this.resKey = ''; this.stats = null; this.statsAt = 0; },
  abort() {
    for (const k of ['ctl', 'statsCtl']) if (this[k] && this[k].abort) { try { this[k].abort(); } catch (_) { /* ignore */ } }
    this.ctl = this.statsCtl = null;
    this.busy = false;
  },
  query(v) { // the request for what a view shows
    const box = MapMath.viewBox(v);
    let west = box.west, east = box.east;
    if (east - west >= 359 || west < -180 || east > 180) { west = -180; east = 180; }
    const mx = (east - west) * 0.05, my = (box.north - box.south) * 0.05;
    const c = (x, lo, hi) => MapMath.clamp(x, lo, hi).toFixed(3);
    return 'heat?bbox=' + [c(west - mx, -180, 180), c(box.south - my, -90, 90), c(east + mx, -180, 180), c(box.north + my, -90, 90)].join(',') +
      '&zoom=' + (Math.round(v.zoom * 10) / 10) + '&alt=' + this.alt + '&days=' + (this.days || 'all') + '&max=8000';
  },
  // Fetch the cells for a view if the view or the filters changed, or the data is old. One request at a time; a newer one aborts it.
  fetch(v, done, force) {
    const q = this.query(v), age = Date.now() - this.resAt;
    if (!force && q === this.resKey && age < MAP_HEAT_REFRESH_MS) return;
    if (this.ctl && this.ctl.abort) { try { this.ctl.abort(); } catch (_) { /* ignore */ } }
    let ctl = null;
    try { ctl = new AbortController(); } catch (_) { /* ignore */ }
    const mine = this.ctl = ctl || {};
    this.resKey = q; this.resAt = Date.now(); this.busy = true;
    mapGet(q, ctl ? ctl.signal : undefined).then((j) => {
      if (this.ctl !== mine) return;
      this.res = j; this.error = '';
    }).catch((e) => {
      if (this.ctl !== mine || (e && e.name === 'AbortError')) return;
      this.error = e && e.message ? e.message : 'error';
      this.resKey = ''; // try again at the next refresh
    }).then(() => { if (this.ctl === mine) { this.ctl = null; this.busy = false; done(); } });
  },
  fetchStats(done, force) {
    if (!force && (this.statsCtl || Date.now() - this.statsAt < MAP_HEAT_REFRESH_MS)) return;
    let ctl = null;
    try { ctl = new AbortController(); } catch (_) { /* ignore */ }
    const mine = this.statsCtl = ctl || {};
    this.statsAt = Date.now();
    mapGet('heat/stats', ctl ? ctl.signal : undefined).then((j) => { if (this.statsCtl === mine) { this.stats = j; this.error = ''; } })
      .catch((e) => { if (this.statsCtl === mine && !(e && e.name === 'AbortError')) { this.error = e && e.message ? e.message : 'error'; this.statsAt = Date.now(); } })
      .then(() => { if (this.statsCtl === mine) { this.statsCtl = null; done(); } });
  },
  periodLabel(days) { return t('map.heat.p.' + days); },
  bandLabel(b) {
    if (b === 'low') return t('map.heat.alt.low', Units.altM(3000));
    if (b === 'mid') return t('map.heat.alt.mid', Units.altM(3000), Units.altM(9000));
    if (b === 'high') return t('map.heat.alt.high', Units.altM(9000));
    return t('map.heat.alt.' + b);
  },
};

// ======================================================================================================================
// The view
// ======================================================================================================================
const MAP_COL = { aircraft: '#ffb84a', aprs: '#46d19a', sonde: '#ff6b6b', ais: '#4aa3ff', sat: '#d98cff', me: '#ffffff', ring: '#ffd24a' };
const MAP_LAYERS = ['aircraft', 'aprs', 'sonde', 'ais', 'sat', 'me', 'rings', 'heat'];
const MAP_LAYER_KEYS = { aircraft: 'map.layer.aircraft', aprs: 'map.layer.aprs', sonde: 'map.layer.sonde', ais: 'map.layer.ais', sat: 'map.layer.sat', me: 'map.layer.me', rings: 'map.layer.rings', heat: 'map.layer.heat' };
const MAP_LAYER_DEFAULT = { aircraft: true, aprs: true, sonde: true, ais: true, sat: true, me: true, rings: true, heat: false };
const MAP_RINGS_KM = [25, 50, 100, 200];
const MAP_ZOOM_MIN = 1, MAP_ZOOM_MAX = 18;

const MapView = {
  offline: false,
  count: 0,
  internals: { MapMath, MapData, MapHeat, MapCoast },
  redrawAll() { mapInvalidateAll(); },
  setOffline(on) {
    this.offline = !!on;
    Store.set('map.offline', this.offline ? '1' : '0');
    if (this.offline) { MapCoast.last = 0; }
    mapInvalidateAll();
    MapData.views.forEach((v) => v.syncControls());
  },
  // attach(containerEl, {layers, layerBar, heat, persist}) -> the view, or null when the container is not usable.
  //   layers    {aircraft: true, ...}: which layers are on (the others keep their defaults)
  //   layerBar  an element to put the layer checkboxes in; true (default) = inside the container; false = none
  //   heat      an element to put the history controls (height band, period, legend, export, clear) in; omitted = none
  //   persist   remember the view and the layers between visits (Store)
  attach(container, opts) {
    try { return mapCreate(container, opts || {}); } catch (e) { console.error(e); return null; }
  },
};

function mapCss(name, fallback) {
  try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch (_) { return fallback; }
}

function mapEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function mapAgo(iso) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  return s < 90 ? t('map.ago.s', s) : s < 5400 ? t('map.ago.m', Math.round(s / 60)) : t('map.ago.h', Math.round(s / 3600));
}

const mapPos = (lat, lon) => lat.toFixed(4) + ', ' + lon.toFixed(4);

function mapCreate(container, opts) {
  if (!container || !container.appendChild) return null;
  const persist = !!opts.persist;
  const layers = Object.assign({}, MAP_LAYER_DEFAULT);
  const take = (src) => { if (src && typeof src === 'object') MAP_LAYERS.forEach((n) => { if (typeof src[n] === 'boolean') layers[n] = src[n]; }); };
  if (persist) {
    try { take(JSON.parse(Store.get('map.layers') || '{}')); } catch (_) { /* ignore */ }
  }
  take(opts.layers);

  // ---- DOM ----
  const wrap = mapEl('div', 'map-wrap');
  const canvas = mapEl('canvas', 'map-canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', t('map.canvas'));
  const ctlBox = mapEl('div', 'map-ctl');
  const mkBtn = (txt, key, fn) => {
    const b = mapEl('button', 'map-btn', txt);
    b.type = 'button'; b.title = t(key); b.setAttribute('aria-label', t(key));
    b.addEventListener('click', fn);
    ctlBox.appendChild(b);
    return b;
  };
  const bIn = mkBtn('+', 'map.zoomin', () => zoomBy(1));
  const bOut = mkBtn('−', 'map.zoomout', () => zoomBy(-1));
  const bMe = mkBtn('⌖', 'map.me', () => centreOnMe());
  const bOff = mkBtn(t('map.offline'), 'map.offline.title', () => MapView.setOffline(!MapView.offline));
  bOff.classList.add('map-btn-wide');
  const attr = mapEl('div', 'map-attr');
  const attrLink = mapEl('a', '', t('map.attr'));
  attrLink.href = 'https://www.openstreetmap.org/copyright';
  attrLink.target = '_blank'; attrLink.rel = 'noopener noreferrer';
  const attrNe = mapEl('span', 'map-attr-ne', '');
  attr.appendChild(attrLink); attr.appendChild(attrNe);
  const note = mapEl('div', 'map-note', '');
  note.hidden = true;
  note.setAttribute('role', 'status');
  const info = mapEl('div', 'map-info');
  info.hidden = true;
  const infoHead = mapEl('div', 'map-info-h', '');
  const infoX = mapEl('button', 'map-info-x', '×');
  infoX.type = 'button'; infoX.title = t('map.close'); infoX.setAttribute('aria-label', t('map.close'));
  const infoBody = mapEl('dl', 'kv map-kv');
  info.appendChild(infoX); info.appendChild(infoHead); info.appendChild(infoBody);
  [canvas, ctlBox, note, info, attr].forEach((e) => wrap.appendChild(e));
  container.appendChild(wrap);

  // ---- state ----
  const inst = {
    canvas, layers, lat: 46.17, lon: 21.3, zoom: 3, w: 0, h: 0, hits: [], sel: null, dirty: false, raf: 0, dead: false, inView: true,
    frames: 0, errs: 0, lastErr: '', movedAt: 0,
  };
  let viewKnown = false;
  if (persist) {
    try {
      const sv = JSON.parse(Store.get('map.view') || 'null');
      if (sv && mapNum(sv.lat) && mapNum(sv.lon) && mapNum(sv.z)) {
        inst.lat = MapMath.clampLat(sv.lat); inst.lon = MapMath.wrapLon(sv.lon); inst.zoom = MapMath.clamp(sv.z, MAP_ZOOM_MIN, MAP_ZOOM_MAX); viewKnown = true;
      }
    } catch (_) { /* ignore */ }
  }
  const tiles = mapTileCache({ onChange: () => inst.invalidate() });
  inst.tiles = tiles;

  const view = () => ({ lat: inst.lat, lon: inst.lon, zoom: inst.zoom, w: inst.w, h: inst.h });
  const moved = () => { inst.movedAt = Date.now(); };
  const minZoom = () => MapMath.clamp(Math.log2(Math.max(64, inst.h) / 256), MAP_ZOOM_MIN, 4);
  const saveSoon = mapThrottle(() => { if (persist) Store.set('map.view', JSON.stringify({ lat: inst.lat, lon: inst.lon, z: Math.round(inst.zoom * 100) / 100 })); }, 600);

  inst.isShown = () => {
    if (inst.dead || canvas.isConnected === false) return false;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
    if (!inst.inView) return false;
    return !canvas.getClientRects || canvas.getClientRects().length > 0;
  };
  inst.invalidate = () => {
    if (inst.dead || inst.dirty) return;
    inst.dirty = true;
    const f = () => { inst.raf = 0; inst.dirty = false; draw(); };
    inst.raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16);
  };
  inst.setView = (lat, lon, zoom) => {
    if (mapNum(lat)) inst.lat = MapMath.clampLat(lat);
    if (mapNum(lon)) inst.lon = MapMath.wrapLon(lon);
    if (mapNum(zoom)) inst.zoom = MapMath.clamp(zoom, minZoom(), MAP_ZOOM_MAX);
    viewKnown = true;
    moved(); saveSoon(); inst.invalidate();
  };
  function zoomAt(sx, sy, nz) {
    nz = MapMath.clamp(nz, minZoom(), MAP_ZOOM_MAX);
    if (nz === inst.zoom) return;
    const g = MapMath.projector(view()).inv(sx, sy); // the position under the pointer stays under it
    inst.zoom = nz;
    const Z = nz;
    const cx = MapMath.lonToX(g.lon, Z) - (sx - inst.w / 2), cy = MapMath.latToY(g.lat, Z) - (sy - inst.h / 2);
    inst.lon = MapMath.wrapLon(MapMath.xToLon(cx, Z));
    inst.lat = MapMath.clampLat(MapMath.yToLat(MapMath.clamp(cy, 0, MapMath.world(Z)), Z));
    moved(); saveSoon(); inst.invalidate();
  }
  function zoomBy(d) { zoomAt(inst.w / 2, inst.h / 2, Math.round(inst.zoom + d)); }
  function panBy(dx, dy) {
    const z = inst.zoom;
    const cx = MapMath.lonToX(inst.lon, z) - dx, cy = MapMath.latToY(inst.lat, z) - dy;
    inst.lon = MapMath.wrapLon(MapMath.xToLon(cx, z));
    inst.lat = MapMath.clampLat(MapMath.yToLat(MapMath.clamp(cy, 0, MapMath.world(z)), z));
    moved(); saveSoon(); inst.invalidate();
  }
  function centreOnMe() {
    const h = MapData.home;
    if (!h.set) { showNote(t('map.me.none')); return; }
    inst.setView(h.lat, h.lon, Math.max(inst.zoom, 8));
  }
  inst.centreOnMe = centreOnMe;
  inst.zoomBy = zoomBy;
  inst.panBy = panBy;

  let noteUntil = 0; // a short message (centre on me without a position) stays for a few seconds, then the standing ones follow the state
  function showNote(txt) {
    note.textContent = txt; note.hidden = !txt;
    noteUntil = txt ? Date.now() + 6000 : 0;
    if (txt) setTimeout(() => inst.invalidate(), 6100);
  }

  // ---- layer checkboxes ----
  const chips = {};
  const bar = opts.layerBar === false ? null : (opts.layerBar && opts.layerBar.appendChild ? opts.layerBar : container);
  if (bar) {
    const row = mapEl('div', 'map-chips');
    MAP_LAYERS.forEach((name) => {
      const lab = mapEl('label', 'chk map-chip');
      const cb = mapEl('input');
      cb.type = 'checkbox'; cb.checked = !!layers[name];
      cb.addEventListener('change', () => {
        layers[name] = cb.checked;
        if (persist) Store.set('map.layers', JSON.stringify(layers));
        if (name === 'heat') MapHeat.resKey = '';
        syncHeatBoxes(); inst.invalidate();
      });
      lab.appendChild(cb); lab.appendChild(mapEl('span', '', t(MAP_LAYER_KEYS[name])));
      row.appendChild(lab);
      chips[name] = cb;
    });
    bar.appendChild(row);
  }
  inst.setLayer = (name, on) => { layers[name] = !!on; if (chips[name]) chips[name].checked = !!on; if (name === 'heat') MapHeat.resKey = ''; syncHeatBoxes(); inst.invalidate(); };

  // ---- history controls ----
  const heatUi = opts.heat && opts.heat.appendChild ? mapHeatControls(opts.heat, inst) : null;
  function syncHeatBoxes() { if (heatUi) heatUi.sync(); }
  // called by the poller while this map is on screen: the history is fetched once the view has stood still for a moment
  inst.tick = () => {
    if (heatUi) MapHeat.fetchStats(() => heatUi.sync());
    if (layers.heat && Date.now() - inst.movedAt > 400) MapHeat.fetch(view(), () => { MapView.redrawAll(); if (heatUi) heatUi.sync(); });
  };
  inst.syncControls = () => {
    bOff.setAttribute('aria-pressed', MapView.offline ? 'true' : 'false');
    bOff.classList.toggle('on', MapView.offline);
    bMe.disabled = false;
    if (heatUi) heatUi.sync();
  };

  // ---- the canvas size ----
  function fit() {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const w = Math.max(1, Math.round(canvas.clientWidth || wrap.clientWidth || 300)), h = Math.max(1, Math.round(canvas.clientHeight || 300));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    inst.w = w; inst.h = h;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  // ---- drawing ----
  const FONT = '11px system-ui, -apple-system, "Segoe UI", sans-serif';
  function label(ctx, txt, x, y, color) {
    ctx.font = FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(txt, x, y);
    ctx.fillStyle = color || '#fff'; ctx.fillText(txt, x, y);
  }
  function arrow(ctx, x, y, hdg, color, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(hdg * Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(0, -size); ctx.lineTo(size * 0.7, size * 0.8); ctx.lineTo(0, size * 0.35); ctx.lineTo(-size * 0.7, size * 0.8); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.stroke();
    ctx.restore();
  }
  function dot(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.stroke();
  }
  function poly(ctx, pts, P, color, width, dash, alpha) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    let px = 0;
    pts.forEach((p, i) => {
      const x = P.x(p.lon), y = P.y(p.lat);
      if (i === 0 || Math.abs(x - px) > P.W / 2) ctx.moveTo(x, y); else ctx.lineTo(x, y); // a jump across the date line starts a new piece
      px = x;
    });
    ctx.stroke();
    ctx.restore();
  }

  function drawTiles(ctx, v) {
    const vt = MapMath.visibleTiles(v);
    const size = vt.size, want = [];
    for (const tl of vt.tiles) {
      const x0 = Math.floor(tl.sx), y0 = Math.floor(tl.sy), sw = Math.ceil(tl.sx + size) - x0, sh = Math.ceil(tl.sy + size) - y0;
      const e = tiles.peek(tl.z, tl.x, tl.y);
      if (e && e.img) { try { ctx.drawImage(e.img, x0, y0, sw, sh); } catch (_) { /* a broken image */ } continue; }
      want.push(tl);
      for (let k = 1; k <= 3 && tl.z - k >= 0; k++) { // a coarser tile that is already here stands in until the real one arrives
        const px = tl.x >> k, py = tl.y >> k, pe = tiles.peek(tl.z - k, px, py);
        if (pe && pe.img) {
          const part = 256 / (1 << k);
          try { ctx.drawImage(pe.img, (tl.x - (px << k)) * part, (tl.y - (py << k)) * part, part, part, x0, y0, sw, sh); } catch (_) { /* ignore */ }
          break;
        }
      }
    }
    want.sort((a, b) => a.d - b.d).forEach((tl) => tiles.request(tl.z, tl.x, tl.y));
  }

  function drawOutline(ctx, v, P, col) {
    // graticule
    const step = MapMath.graticuleStep(v.zoom, 70), box = MapMath.viewBox(v);
    ctx.save();
    ctx.lineWidth = 1; ctx.strokeStyle = col.grid; ctx.fillStyle = col.dim; ctx.font = FONT; ctx.textBaseline = 'top';
    for (let lo = Math.ceil(box.west / step) * step, n = 0; lo <= box.east && n < 400; lo += step, n++) {
      const x = Math.round(P.x(lo)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, v.h); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillText(Math.abs(MapMath.wrapLon(lo)).toFixed(step < 1 ? 2 : 0) + '°' + (MapMath.wrapLon(lo) < 0 ? 'W' : 'E'), x + 3, 3);
    }
    for (let la = Math.ceil(box.south / step) * step, n = 0; la <= box.north && n < 400; la += step, n++) {
      const y = Math.round(P.y(la)) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(v.w, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(Math.abs(la).toFixed(step < 1 ? 2 : 0) + '°' + (la < 0 ? 'S' : 'N'), v.w - 3, y + 3);
    }
    ctx.restore();
    MapCoast.ensure(v, () => inst.invalidate());
    const d = MapCoast.data;
    if (!d) return;
    ctx.save();
    ctx.lineJoin = 'round';
    for (const l of d.lines) {
      if (l.maxLat < box.south || l.minLat > box.north) continue;
      ctx.strokeStyle = l.k === 1 ? col.border : col.coast; ctx.lineWidth = l.k === 1 ? 0.8 : 1.4;
      ctx.beginPath();
      let px = 0;
      for (let i = 0; i < l.lon.length; i++) {
        const x = P.x(l.lon[i]), y = P.y(l.lat[i]);
        if (i === 0 || Math.abs(x - px) > P.W / 2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        px = x;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeat(ctx, v, P) {
    const r = MapHeat.res;
    if (!r || !Array.isArray(r.cells) || !r.cells.length || !(r.max > 0)) return;
    const d = r.cell_deg, lon0 = r.lon0, lat0 = r.lat0;
    ctx.save();
    for (const c of r.cells) {
      const lo = lon0 + c[0] * d, la = lat0 + c[1] * d;
      const x0 = P.x(lo), x1 = P.x(lo + d), y0 = P.y(la + d), y1 = P.y(la);
      if (x1 < -2 || x0 > v.w + 2 || y1 < -2 || y0 > v.h + 2) continue;
      const tt = MapMath.heatT(c[2], r.max), rgb = MapMath.heatRgb(tt);
      ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (0.3 + 0.55 * tt).toFixed(2) + ')';
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0 + 0.5), Math.max(1, y1 - y0 + 0.5));
    }
    ctx.restore();
  }

  function drawRings(ctx, v, P, home) {
    ctx.save();
    ctx.setLineDash([5, 4]); ctx.lineWidth = 1; ctx.strokeStyle = MAP_COL.ring; ctx.globalAlpha = 0.75;
    for (const km of MAP_RINGS_KM) {
      const pts = MapMath.ring(home.lat, home.lon, km, 96);
      ctx.beginPath();
      let px = 0;
      pts.forEach((p, i) => { const x = P.x(p.lon), y = P.y(p.lat); if (i === 0 || Math.abs(x - px) > P.W / 2) ctx.moveTo(x, y); else ctx.lineTo(x, y); px = x; });
      ctx.stroke();
    }
    ctx.restore();
    for (const km of MAP_RINGS_KM) {
      const p = MapMath.destination(home.lat, home.lon, 0, km), x = P.x(p.lon), y = P.y(p.lat);
      if (x > 0 && x < v.w && y > 8 && y < v.h) label(ctx, Units.distShort(km), x + 3, y - 1, MAP_COL.ring);
    }
  }

  function addHit(kind, x, y, r, obj, key) { inst.hits.push({ kind, x, y, r, obj, key }); }

  function drawObjects(ctx, v, P) {
    const z = v.zoom, onScreen = (x, y) => x > -20 && x < v.w + 20 && y > -20 && y < v.h + 20;
    let n = 0;
    if (layers.sat) {
      const s = MapData.sat;
      if (MapData.satPass() && s.track && s.track.length > 1) poly(ctx, s.track, P, MAP_COL.sat, 1.6, [2, 4], 0.9);
    }
    if (layers.sonde) {
      for (const s of MapData.sonde.values()) {
        const tr = s._track || [];
        if (tr.length > 1) poly(ctx, tr, P, MAP_COL.sonde, 1.8, null, 0.8);
        if (s._landing && tr.length) { const l = tr[tr.length - 1]; poly(ctx, [l, s._landing], P, MAP_COL.sonde, 1.4, [4, 4], 0.9); }
      }
    }
    if (layers.aircraft) {
      for (const [id, tr] of MapData.trails) if (MapData.air.has(id)) poly(ctx, tr, P, MAP_COL.aircraft, 2, null, 0.55);
    }
    if (layers.ais) {
      for (const vsl of MapData.ais.values()) {
        if (!mapHasPos(vsl)) continue;
        const x = P.x(vsl.lon), y = P.y(vsl.lat);
        if (!onScreen(x, y)) continue;
        n++;
        const hd = mapNum(vsl.heading) && vsl.heading < 360 ? vsl.heading : mapNum(vsl.cog) ? vsl.cog : null;
        if (hd === null) dot(ctx, x, y, 4, MAP_COL.ais); else arrow(ctx, x, y, hd, MAP_COL.ais, 7);
        if (z >= 8) label(ctx, vsl.name || String(vsl.mmsi), x + 9, y, MAP_COL.ais);
        addHit('ais', x, y, 12, vsl, String(vsl.mmsi));
      }
    }
    if (layers.aprs) {
      for (const st of MapData.aprs.values()) {
        if (!mapHasPos(st)) continue;
        const x = P.x(st.lon), y = P.y(st.lat);
        if (!onScreen(x, y)) continue;
        n++;
        dot(ctx, x, y, 4.5, MAP_COL.aprs);
        if (z >= 7) label(ctx, st.call, x + 8, y, MAP_COL.aprs);
        addHit('aprs', x, y, 12, st, st.call);
      }
    }
    if (layers.sonde) {
      for (const s of MapData.sonde.values()) {
        const tr = s._track || [];
        if (s._burst) { // the highest point of the flight
          const x = P.x(s._burst.lon), y = P.y(s._burst.lat);
          if (onScreen(x, y)) { ctx.save(); ctx.strokeStyle = MAP_COL.sonde; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke(); ctx.restore(); addHit('burst', x, y, 10, s, s.serial); }
        }
        if (s._landing) { // a rough guess, drawn hollow
          const x = P.x(s._landing.lon), y = P.y(s._landing.lat);
          if (onScreen(x, y)) { ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.strokeStyle = MAP_COL.sonde; ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); addHit('landing', x, y, 11, s, s.serial); }
        }
        const p = mapHasPos(s) ? s : tr.length ? tr[tr.length - 1] : null;
        if (!p) continue;
        const x = P.x(p.lon), y = P.y(p.lat);
        if (!onScreen(x, y)) continue;
        n++;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = MAP_COL.sonde; ctx.fillRect(-4.5, -4.5, 9, 9); ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeRect(-4.5, -4.5, 9, 9); ctx.restore();
        if (z >= 5) label(ctx, s.serial, x + 9, y, MAP_COL.sonde);
        addHit('sonde', x, y, 12, s, s.serial);
      }
    }
    if (layers.aircraft) {
      const total = MapData.air.size;
      for (const a of MapData.air.values()) {
        if (!mapHasPos(a)) continue;
        const x = P.x(a.lon), y = P.y(a.lat);
        if (!onScreen(x, y)) continue;
        n++;
        const colr = a.emergency ? '#ff4040' : MAP_COL.aircraft;
        if (mapNum(a.heading)) arrow(ctx, x, y, a.heading, colr, 8); else dot(ctx, x, y, 5, colr);
        if (z >= 7) {
          label(ctx, a.callsign || a.icao, x + 10, y - 5, colr);
          if (z >= 8 && total <= 60) {
            const parts = [];
            if (mapNum(a.alt_ft)) parts.push(Units.alt(a.alt_ft));
            if (mapNum(a.speed_kt)) parts.push(Units.speed(a.speed_kt));
            if (parts.length) label(ctx, parts.join(' · '), x + 10, y + 8, '#ddd');
          }
        }
        addHit('aircraft', x, y, 13, a, a.icao);
      }
    }
    if (layers.sat && MapData.satPass() && MapData.sat.now) {
      const s = MapData.sat.now, x = P.x(s.lon), y = P.y(s.lat);
      n++;
      const km = MapMath.horizonKm(s.altKm);
      if (km > 0) poly(ctx, MapMath.ring(s.lat, s.lon, km, 72), P, MAP_COL.sat, 1, [6, 5], 0.6); // the area the satellite can see
      if (onScreen(x, y)) {
        dot(ctx, x, y, 6, MAP_COL.sat);
        label(ctx, s.name, x + 10, y, MAP_COL.sat);
        addHit('sat', x, y, 14, s, String(s.norad));
      }
    }
    return n;
  }

  function drawMe(ctx, P, home) {
    const x = P.x(home.lon), y = P.y(home.lat);
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = MAP_COL.me;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11); ctx.stroke();
    ctx.restore();
    addHit('me', x, y, 13, home, 'me');
  }

  function drawScale(ctx, v) {
    const sb = MapMath.scaleBar(v.lat, v.zoom, 110, Units.mode);
    const txt = t('map.scale.' + sb.unit, sb.value), x = 10, y = v.h - 26;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y); ctx.lineTo(x + sb.px, y); ctx.lineTo(x + sb.px, y - 4); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y); ctx.lineTo(x + sb.px, y); ctx.lineTo(x + sb.px, y - 4); ctx.stroke();
    ctx.restore();
    label(ctx, txt, x, y - 12, '#fff');
  }

  function draw() {
    if (inst.dead) return;
    try {
      const ctx = fit();
      if (!ctx) return;
      inst.frames++;
      const v = view(), P = MapMath.projector(v);
      const col = { bg: mapCss('--canvas-bg', '#0b0e14'), grid: 'rgba(120,150,190,0.22)', dim: 'rgba(170,185,210,0.8)', coast: '#e8d27a', border: 'rgba(255,150,90,0.7)' };
      inst.hits = [];
      ctx.clearRect(0, 0, v.w, v.h);
      ctx.fillStyle = col.bg; ctx.fillRect(0, 0, v.w, v.h);
      const useTiles = !MapView.offline && tiles.status() !== 'down';
      if (useTiles) drawTiles(ctx, v); else drawOutline(ctx, v, P, col);
      if (layers.heat) drawHeat(ctx, v, P);
      const home = MapData.home;
      if (layers.rings && home.set) drawRings(ctx, v, P, home);
      const n = drawObjects(ctx, v, P);
      if (layers.me && home.set) drawMe(ctx, P, home);
      drawScale(ctx, v);
      attrNe.textContent = useTiles ? '' : ' · ' + t('map.attr.ne');
      const msg = MapView.offline ? t('map.tiles.off') : !useTiles ? t('map.tiles.down') : '';
      const empty = n === 0 && !(layers.heat && MapHeat.res && MapHeat.res.cells && MapHeat.res.cells.length);
      if (Date.now() >= noteUntil) {
        const txt = msg || (empty ? t('map.empty') : '');
        note.textContent = txt; note.hidden = !txt;
      }
      refreshInfo();
    } catch (e) {
      inst.errs++;
      if (String(e && e.message) !== inst.lastErr) { inst.lastErr = String(e && e.message); console.error('map draw:', e); }
    }
  }
  inst.draw = draw;

  // ---- the info box (text only) ----
  function kvRow(dt, dd) {
    infoBody.appendChild(mapEl('dt', '', dt));
    infoBody.appendChild(mapEl('dd', '', dd));
  }
  function fromHome(o) {
    const h = MapData.home;
    return h.set && mapHasPos(o) ? Units.dist(MapMath.distKm(h.lat, h.lon, o.lat, o.lon)) : null;
  }
  function fillInfo(sel) {
    const o = sel.obj;
    infoBody.textContent = '';
    const row = (k, v) => { if (v !== undefined && v !== null && v !== '') kvRow(t(k), String(v)); };
    const pos = (x) => (mapHasPos(x) ? mapPos(x.lat, x.lon) : null);
    switch (sel.kind) {
      case 'aircraft':
        infoHead.textContent = t('map.i.aircraft', o.callsign || o.icao);
        row('map.f.callsign', o.callsign); row('map.f.origin', [o.airline || o.reg, o.country].filter(Boolean).join(' · '));
        row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.alt_ft) ? Units.alt(o.alt_ft) : null);
        row('map.f.speed', mapNum(o.speed_kt) ? Units.speed(o.speed_kt) : null); row('map.f.course', mapNum(o.heading) ? Math.round(o.heading) + '°' : null);
        row('map.f.vrate', mapNum(o.vrate_fpm) ? Units.vrate(o.vrate_fpm) : null); row('map.f.squawk', o.squawk); row('map.f.emerg', o.emergency);
        row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        break;
      case 'aprs':
        infoHead.textContent = t('map.i.aprs', o.call);
        row('map.f.pos', pos(o)); row('map.f.type', o.type); row('map.f.alt', mapNum(o.alt_m) ? Units.altM(o.alt_m) : null);
        row('map.f.speed', mapNum(o.speed_kmh) ? Units.speedKmh(o.speed_kmh) : null); row('map.f.course', mapNum(o.course) ? o.course + '°' : null);
        row('map.f.path', Array.isArray(o.path) ? o.path.join(', ') : null); row('map.f.comment', o.comment || o.info);
        row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        break;
      case 'sonde': case 'burst': case 'landing': {
        const title = sel.kind === 'burst' ? 'map.i.burst' : sel.kind === 'landing' ? 'map.i.landing' : 'map.i.sonde';
        infoHead.textContent = t(title, o.serial);
        if (sel.kind === 'burst' && o._burst) {
          row('map.f.pos', mapPos(o._burst.lat, o._burst.lon)); row('map.f.max', Units.altM(o._burst.alt)); row('map.f.basis', t('map.burst.basis'));
        } else if (sel.kind === 'landing' && o._landing) {
          row('map.f.pos', mapPos(o._landing.lat, o._landing.lon)); row('map.f.in', Math.round(o._landing.seconds / 60) + ' min'); row('map.f.basis', t('map.landing.basis'));
        } else {
          row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.alt_m) ? Units.altM(o.alt_m) : null);
          const sk = 'map.sonde.state.' + o.state; row('map.f.state', o.state && t(sk) !== sk ? t(sk) : null);
          row('map.f.vrate', mapNum(o.climb_ms) ? Units.vrate(o.climb_ms / 0.00508) : null); row('map.f.speed', mapNum(o.speed_ms) ? Units.speedKmh(o.speed_ms * 3.6) : null);
          row('map.f.max', mapNum(o.max_alt_m) && o.max_alt_m > 0 ? Units.altM(o.max_alt_m) : null); row('map.f.freq', mapNum(o.freq_hz) ? (o.freq_hz / 1e6).toFixed(3) + ' MHz' : null);
          row('map.f.batt', mapNum(o.batt_v) ? o.batt_v.toFixed(1) + ' V' : null); row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        }
        break;
      }
      case 'ais':
        infoHead.textContent = t('map.i.ais', o.name || o.mmsi);
        row('map.f.name', o.name); row('map.f.callsign', o.callsign); row('map.f.shiptype', o.ship_type_text || o.aton_text); row('map.f.origin', [o.flag, o.country].filter(Boolean).join(' '));
        row('map.f.pos', pos(o)); row('map.f.speed', mapNum(o.sog_kn) ? Units.speed(o.sog_kn) : null);
        row('map.f.course', mapNum(o.cog) ? Math.round(o.cog) + '°' : null); row('map.f.dest', o.destination); row('map.f.state', o.nav_status_text);
        row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        break;
      case 'sat':
        infoHead.textContent = t('map.i.sat', o.name);
        row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.altKm) ? Units.altM(o.altKm * 1000) : null); row('map.f.el', mapNum(o.el) ? Math.round(o.el) + '°' : null);
        break;
      case 'me':
        infoHead.textContent = t('map.i.me'); row('map.f.pos', pos(o));
        break;
      default:
        break;
    }
  }
  function refreshInfo() {
    if (!inst.sel) return;
    const cur = inst.hits.find((h) => h.kind === inst.sel.kind && h.key === inst.sel.key);
    if (!cur) { closeInfo(); return; }
    inst.sel.obj = cur.obj;
    fillInfo(inst.sel);
  }
  function openInfo(h) {
    inst.sel = { kind: h.kind, key: h.key, obj: h.obj };
    fillInfo(inst.sel);
    info.hidden = false;
  }
  function closeInfo() { inst.sel = null; info.hidden = true; }
  infoX.addEventListener('click', closeInfo);
  inst.hitAt = (x, y) => {
    let best = null, bd = Infinity;
    for (const h of inst.hits) { const d = Math.hypot(h.x - x, h.y - y); if (d <= h.r + 6 && d < bd) { best = h; bd = d; } }
    return best;
  };
  inst.click = (x, y) => { const h = inst.hitAt(x, y); if (h) openInfo(h); else closeInfo(); };

  // ---- pointer, wheel and keyboard ----
  const ptrs = new Map();
  let drag = null;
  const local = (e) => { const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0 }; return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button > 0) return;
    const p = local(e);
    ptrs.set(e.pointerId, p);
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    if (ptrs.size === 1) drag = { x0: p.x, y0: p.y, t0: Date.now(), moved: 0, pinch: false };
    else if (drag) drag.pinch = true;
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    const old = ptrs.get(e.pointerId);
    if (!old) return;
    const p = local(e);
    ptrs.set(e.pointerId, p);
    if (ptrs.size === 1) {
      if (drag) drag.moved += Math.hypot(p.x - old.x, p.y - old.y);
      panBy(p.x - old.x, p.y - old.y);
    } else if (ptrs.size === 2) {
      const ids = [...ptrs.keys()], other = ptrs.get(ids[0] === e.pointerId ? ids[1] : ids[0]);
      const d0 = Math.hypot(old.x - other.x, old.y - other.y), d1 = Math.hypot(p.x - other.x, p.y - other.y);
      if (d0 > 10 && d1 > 10) zoomAt((p.x + other.x) / 2, (p.y + other.y) / 2, inst.zoom + Math.log2(d1 / d0));
      panBy((p.x - old.x) / 2, (p.y - old.y) / 2);
      if (drag) drag.pinch = true;
    }
  });
  const up = (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    ptrs.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    if (!ptrs.size) {
      canvas.classList.remove('grabbing');
      if (drag && e.type === 'pointerup' && !drag.pinch && drag.moved < 6 && Date.now() - drag.t0 < 700) inst.click(p.x, p.y);
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = local(e), k = e.ctrlKey ? 0.012 : 0.0016, dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(p.x, p.y, inst.zoom - dy * k);
  }, { passive: false });
  canvas.addEventListener('dblclick', (e) => { const p = local(e); zoomAt(p.x, p.y, Math.round(inst.zoom) + 1); });
  canvas.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const big = e.shiftKey ? 0.5 : 0.2;
    let used = true;
    switch (e.key) {
      case '+': case '=': zoomBy(1); break;
      case '-': case '_': zoomBy(-1); break;
      case 'ArrowLeft': panBy(inst.w * big, 0); break;
      case 'ArrowRight': panBy(-inst.w * big, 0); break;
      case 'ArrowUp': panBy(0, inst.h * big); break;
      case 'ArrowDown': panBy(0, -inst.h * big); break;
      case 'Home': centreOnMe(); break;
      case 'Escape': closeInfo(); break;
      default: used = false;
    }
    if (used) e.preventDefault();
  });

  // ---- size, visibility, life cycle ----
  let ro = null, io = null;
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => inst.invalidate()); ro.observe(canvas); }
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((ents) => { inst.inView = ents.some((x) => x.isIntersecting); if (inst.inView) { inst.invalidate(); MapData.wake(); } });
    io.observe(canvas);
  }
  const onResize = () => inst.invalidate();
  window.addEventListener('resize', onResize);
  inst.destroy = () => {
    inst.dead = true;
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    window.removeEventListener('resize', onResize);
    MapData.remove(inst);
    tiles.clear();
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
  };
  inst.closeInfo = closeInfo;

  MapData.add(inst);
  MapView.count++;
  inst.syncControls();
  if (!viewKnown) { // first visit: the receiver if its position is known, else the whole world
    inst.zoom = 2;
    mapGet('home').then((h) => {
      MapData.setHome(h);
      if (!viewKnown && MapData.home.set) inst.setView(MapData.home.lat, MapData.home.lon, 8);
    }).catch(() => { /* no position: stay on the world */ });
  }
  inst.invalidate();
  return inst;
}

// The controls of the flight-path history card: height band, period, legend, statistics, export links, clear button.
function mapHeatControls(host, inst) {
  const box = mapEl('div', 'map-heat');
  const help = mapEl('div', 'hint', t('map.heat.help'));
  const row = mapEl('div', 'row2');
  const labA = mapEl('label'), labP = mapEl('label');
  labA.appendChild(mapEl('span', '', t('map.heat.alt')));
  labP.appendChild(mapEl('span', '', t('map.heat.period')));
  const selA = mapEl('select'), selP = mapEl('select');
  selA.setAttribute('aria-label', t('map.heat.alt')); selP.setAttribute('aria-label', t('map.heat.period'));
  MAP_HEAT_BANDS.forEach((b) => { const o = mapEl('option'); o.value = b; selA.appendChild(o); });
  MAP_HEAT_DAYS.forEach((d) => { const o = mapEl('option', '', MapHeat.periodLabel(d)); o.value = String(d); selP.appendChild(o); });
  labA.appendChild(selA); labP.appendChild(selP);
  row.appendChild(labA); row.appendChild(labP);
  const legend = mapEl('canvas', 'map-legend');
  legend.setAttribute('role', 'img');
  legend.setAttribute('aria-label', t('map.heat.legend'));
  const legTxt = mapEl('div', 'hint');
  const stats = mapEl('div', 'hint');
  const where = mapEl('div', 'hint');
  const err = mapEl('div', 'hint warn');
  err.hidden = true;
  const btns = mapEl('div', 'btns');
  const aCsv = mapEl('a', 'btnlink', t('map.heat.csv')), aGeo = mapEl('a', 'btnlink', t('map.heat.geojson'));
  aCsv.download = 'flight-heat.csv'; aGeo.download = 'flight-heat.geojson';
  const bClear = mapEl('button', 'map-danger', t('map.heat.clear'));
  bClear.type = 'button';
  btns.appendChild(aCsv); btns.appendChild(aGeo);
  [help, row, legend, legTxt, stats, where, err, btns, bClear].forEach((e) => box.appendChild(e));
  host.appendChild(box);

  selA.value = MapHeat.alt; selP.value = String(MapHeat.days);
  const changed = () => {
    MapHeat.alt = selA.value; MapHeat.days = parseInt(selP.value, 10) || 0;
    MapHeat.save(); MapHeat.resKey = '';
    ui.sync(); MapView.redrawAll();
  };
  selA.addEventListener('change', changed);
  selP.addEventListener('change', changed);

  bClear.addEventListener('click', () => {
    if (MapHeat.clearing) return; // a second click while the first request runs does nothing
    const st = MapHeat.stats;
    if (!window.confirm(t('map.heat.confirm', st ? st.positions : '?', st ? st.days : '?'))) return;
    MapHeat.clearing = true;
    ui.sync();
    api('heat/clear', 'POST', { confirm: true }).then(() => {
      MapHeat.reset();
      MapHeat.clearing = false;
      stats.textContent = t('map.heat.cleared');
      MapHeat.fetchStats(() => ui.sync(), true);
      MapView.redrawAll();
    }).catch((e) => {
      MapHeat.clearing = false;
      MapHeat.error = e && e.message ? e.message : 'error';
      ui.sync();
    });
  });

  function drawLegend() {
    const c = legend, r = MapHeat.res;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const w = Math.max(120, Math.round(c.clientWidth || 260)), h = 38;
    c.style.height = h + 'px';
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const x0 = 8, x1 = w - 8, y0 = 4, bh = 10;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 10; i++) { const rgb = MapMath.heatRgb(i / 10); g.addColorStop(i / 10, 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'); }
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, bh);
    ctx.fillStyle = mapCss('--dim', '#8b94a7'); ctx.strokeStyle = ctx.fillStyle; ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.lineWidth = 1;
    const max = r && r.max > 0 ? r.max : 0;
    if (!max) { ctx.textAlign = 'left'; ctx.fillText('0', x0, y0 + bh + 4); return; }
    let lastX = -100;
    MapMath.legendTicks(max).forEach((v, i, all) => {
      const x = x0 + MapMath.heatT(v, max) * (x1 - x0), last = i === all.length - 1;
      ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, y0 + bh); ctx.lineTo(Math.round(x) + 0.5, y0 + bh + 3); ctx.stroke();
      ctx.textAlign = last ? 'right' : 'center';
      if (last || x - lastX > 34) { ctx.fillText(v.toLocaleString('en-US'), x, y0 + bh + 4); lastX = x; }
    });
  }

  const ui = {
    sync() {
      MAP_HEAT_BANDS.forEach((b, i) => { selA.options[i].textContent = MapHeat.bandLabel(b); });
      selA.value = MapHeat.alt; selP.value = String(MapHeat.days);
      const q = '?alt=' + MapHeat.alt + '&days=' + (MapHeat.days || 'all');
      aCsv.href = '/api/heat/export' + q + '&format=csv'; aGeo.href = '/api/heat/export' + q + '&format=geojson';
      const r = MapHeat.res, st = MapHeat.stats, on = !!inst.layers.heat;
      const cellKm = (r && r.cell_deg ? r.cell_deg : 0.01) * 111.2, lat = inst.lat;
      legTxt.textContent = on
        ? t('map.heat.legend') + '. ' + MapHeat.bandLabel(MapHeat.alt) + ', ' + MapHeat.periodLabel(MapHeat.days) + '. ' +
          t('map.heat.cell', Units.small(cellKm * 1000 * Math.cos(lat * Math.PI / 180)), Units.small(cellKm * 1000))
        : t('map.heat.off');
      if (on && r) {
        const cnt = r.cells ? r.cells.length : 0;
        legTxt.textContent += ' ' + (cnt ? t('map.heat.showing', cnt.toLocaleString('en-US'), Number(r.total).toLocaleString('en-US'), r.level > 0 ? t('map.heat.coarse') : '') : t('map.heat.empty'));
      }
      stats.textContent = st && st.positions > 0
        ? t('map.heat.stats', Number(st.positions).toLocaleString('en-US'), st.aircraft, st.days, st.per_day && st.per_day.length ? st.per_day[0].day : '–')
        : st ? t('map.heat.stats.none') : '';
      where.textContent = st ? (st.persistent ? t('map.heat.where', st.where) : t('map.heat.mem')) : '';
      err.hidden = !MapHeat.error;
      err.textContent = MapHeat.error ? t('map.heat.err', MapHeat.error) : '';
      bClear.disabled = MapHeat.clearing || !(st && st.positions > 0);
      bClear.textContent = MapHeat.clearing ? t('map.heat.clearing') : t('map.heat.clear');
      drawLegend();
    },
  };
  Units.watch(() => ui.sync());
  ui.sync();
  return ui;
}

// ======================================================================================================================
// The Map sub-tab in More: a layer card (left on wide screens), the map, and the history card.
// ======================================================================================================================
ExtUI.sub('more', 'map', 'more.map', '');
const mapCardLayers = ExtUI.card({ tab: 'more', sub: 'map', side: 'aside', id: 'map-layers', title: 'map.layers.h', html: '<div id="map-chips"></div><div class="hint" data-i18n="map.privacy"></div>' });
const mapCardMap = ExtUI.card({ tab: 'more', sub: 'map', side: 'main', id: 'map-card', title: 'map.h', html: '<div id="map-box" class="map-box"></div>' });
const mapCardHeat = ExtUI.card({ tab: 'more', sub: 'map', side: 'main', id: 'map-history', title: 'map.heat.h', html: '<div id="map-heatbox"></div>' });

SDR.onInit.push(() => {
  try {
    MapView.offline = Store.get('map.offline') === '1';
    MapHeat.load();
    mapHookEvents();
    Units.watch(() => mapInvalidateAll());
    const pick = (card, sel) => (card && card.querySelector ? card.querySelector(sel) : null);
    const box = pick(mapCardMap, '#map-box');
    if (box) {
      MapView.tab = MapView.attach(box, { layerBar: pick(mapCardLayers, '#map-chips') || true, heat: pick(mapCardHeat, '#map-heatbox') || undefined, persist: true });
    }
  } catch (e) { console.error(e); } // a failure here must not stop the other features from starting
});

if (typeof module !== 'undefined' && module.exports) module.exports = { MapMath, MapData, MapHeat, MapCoast, MapView, mapTileCache };
