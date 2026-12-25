// Map view (More > Map) and the reusable MapView.attach(containerEl, {layers}): one slippy map for ADS-B aircraft, APRS stations,
// radiosondes, AIS ships, the selected satellite pass, airports (open data, web/airports.js), mobile cell towers (the Cells tool's
// /api/cells/sites), this receiver, range rings and the long-term flight-path heat map. It is also the control room: one chip per
// layer with a live count and, for the layers that have a decoder, a start/stop button (MapCtl below).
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
  'map.empty': 'Nothing to show on the map yet. Press the play button on Aircraft, Ships, Balloons or APRS to start it.',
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
  // ---- control room: layer chips, start/stop, summary ----
  'map.ctl.group': 'Map layers',
  'map.chip.aircraft': 'Aircraft',
  'map.chip.ais': 'Ships',
  'map.chip.sonde': 'Balloons',
  'map.chip.aprs': 'APRS',
  'map.chip.sat': 'Satellite',
  'map.chip.airports': 'Airports',
  'map.chip.cells': 'Cells',
  'map.chip.me': 'Me',
  'map.chip.rings': 'Rings',
  'map.chip.heat': 'History',
  'map.layer.airports': 'Airports',
  'map.layer.cells': 'Mobile cell towers',
  'map.ctl.show': 'Show {0}',
  'map.ctl.hide': 'Hide {0}',
  'map.ctl.start': 'Start {0}',
  'map.ctl.stop': 'Stop {0}',
  'map.ctl.arm': 'Arm the selected pass',
  'map.ctl.cancel': 'Cancel the armed pass',
  'map.ctl.stops': 'Stops {0}',
  'map.ctl.go': 'Start {0}',
  'map.ctl.keep': 'Keep it',
  'map.ctl.pick.pass': 'Pick a satellite pass in the Pass planner first.',
  'map.ctl.pick.freq': 'Pick a signal frequency in the Pass planner first.',
  'map.ctl.err': 'Could not start {0}: {1}',
  'map.ctl.zoomin': 'Zoom in to see airports',
  'map.sum.h': 'On the map',
  'map.sum.none': 'Nothing on the map yet',
  'map.sum.aircraft': '{0} aircraft',
  'map.sum.aircraft.1': '1 aircraft',
  'map.sum.ais': '{0} ships',
  'map.sum.ais.1': '1 ship',
  'map.sum.sonde': '{0} balloons',
  'map.sum.sonde.1': '1 balloon',
  'map.sum.aprs': '{0} APRS stations',
  'map.sum.aprs.1': '1 APRS station',
  'map.sum.sat': '1 satellite',
  'map.sum.sat.1': '1 satellite',
  'map.sum.airports': '{0} airports in view',
  'map.sum.airports.1': '1 airport in view',
  'map.sum.cells': '{0} cell towers',
  'map.sum.cells.1': '1 cell tower',
  'map.legend.h': 'Cell operators',
  'map.legend.n': '{0} more',
  'map.act.track': 'Track',
  'map.act.untrack': 'Stop tracking',
  'map.act.open': 'Open in tool',
  'map.act.zoom': 'Zoom here',
  'map.i.airport': 'Airport {0}',
  'map.i.cell': 'Cell tower {0}',
  'map.f.trail': 'Trail',
  'map.trail': '{0} positions, {1}',
  'map.f.airport': 'Nearest airport',
  'map.airport.near': '{0} {1}, {2} {3}',
  'map.f.iata': 'IATA',
  'map.f.elev': 'Elevation',
  'map.f.size': 'Size',
  'map.airport.large': 'Large airport',
  'map.airport.medium': 'Medium airport',
  'map.f.source': 'Source',
  'map.airport.src': 'OurAirports (public domain), not live',
  'map.f.operator': 'Operator',
  'map.f.tech': 'Technology',
  'map.f.plmn': 'Network code',
  'map.f.country': 'Country',
  'map.f.level': 'Signal',
  'map.f.bearing': 'Direction',
  'map.f.rises': 'Rises',
  'map.f.sets': 'Sets',
  'map.f.peak': 'Peak elevation',
  'map.f.dir': 'Moves from',
  'map.f.pass': 'Pass',
  'map.pass.soon': 'rises in {0}',
  'map.pass.up': 'above the horizon, sets in {0}',
  'map.pass.done': 'ended {0} ago',
  'map.pass.dir': '{0} to {1}',
  'map.dur.s': '{0} s',
  'map.dur.m': '{0} min',
  'map.dur.h': '{0} h {1} min',
  'map.cell.unknown': 'unknown operator',
  'map.cell.src': 'Database lookup: the position is what the database says, not measured here',
  'map.f.provider': 'Database',
  'map.f.accuracy': 'Accuracy',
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

// ======================================================================================================================
// Control room logic (no DOM): which job a layer needs, what its play button does and what that stops, the body that starts the job,
// the nearest airport, cell operator colours, the one-line summary. Tested in tests/web/map.test.js.
// ======================================================================================================================
const MapCtl = (() => {
  // type 'live'  = a decoder is behind the layer; its job name is the `state` of the status while it runs
  // type 'pass'  = the pass scheduler (sat/auto): arming it does not take the dongle until the pass starts
  // type 'plain' = a switch and nothing else (data that is already here, or open data)
  // tool = the Nav entry that has the full controls of the layer
  const LAYERS = {
    aircraft: { type: 'live', job: 'adsb', tool: ['adsb', null], icon: 'adsb' },
    ais: { type: 'live', job: 'ais', tool: ['more', 'ais'], icon: 'more/ais' },
    sonde: { type: 'live', job: 'sonde', tool: ['more', 'sonde'], icon: 'more/sonde' },
    aprs: { type: 'live', job: 'aprs', tool: ['aprs', null], icon: 'aprs' },
    sat: { type: 'pass', job: null, tool: ['sat', 'passes'], icon: 'sat/passes' },
    airports: { type: 'plain', job: null, tool: null, icon: 'airport' },
    cells: { type: 'plain', job: null, tool: ['more', 'cells'], icon: 'more/cells' },
    me: { type: 'plain', job: null, tool: null, icon: 'locate' },
    rings: { type: 'plain', job: null, tool: null, icon: 'rings' },
    heat: { type: 'plain', job: null, tool: null, icon: 'heat' },
  };
  const LIVE = ['aircraft', 'ais', 'sonde', 'aprs', 'sat'], PLACES = ['airports', 'cells', 'me', 'rings', 'heat'];
  const SUMMARY = ['aircraft', 'ais', 'sonde', 'aprs', 'sat', 'airports', 'cells'];
  const idle = (state) => !state || state === 'idle';
  const spec = (layer) => LAYERS[layer] || null;
  const layerOfJob = (state) => Object.keys(LAYERS).find((k) => LAYERS[k].job === state) || null;

  // 'idle' | 'live' | 'armed': what the decoder behind a layer is doing. env = {state, satauto, pass, freq}
  const phase = (layer, env) => {
    const sp = spec(layer);
    if (!sp || !env) return 'idle';
    if (sp.type === 'live') return env.state === sp.job ? 'live' : 'idle';
    if (sp.type === 'pass') return env.satauto === 'running' ? 'live' : env.satauto === 'armed' ? 'armed' : 'idle';
    return 'idle';
  };

  // What starting this layer would stop right now: {job, layer} (layer is null for a job that has no layer, such as listen), or null.
  // The server runs one job at a time and a new start replaces the old one, so this is the thing to say before it happens.
  // Arming the pass scheduler stops nothing now (the radio is only taken when the pass starts).
  const stopWarning = (layer, env) => {
    const sp = spec(layer);
    if (!sp || sp.type !== 'live' || !env || idle(env.state) || env.state === sp.job) return null;
    return { job: env.state, layer: layerOfJob(env.state) };
  };

  // What the play/stop button of a layer does when pressed:
  //   {action: 'none'}                   a plain layer has no button
  //   {action: 'stop'}                   it runs (or the pass is armed): stop it
  //   {action: 'confirm', warn}          another job runs: say what it stops first, start on the second press
  //   {action: 'start'}                  nothing is in the way
  //   {action: 'pick', need: 'pass'|'freq'}  the pass scheduler needs a pass and a frequency from the Satellites tool first
  const press = (layer, env) => {
    const sp = spec(layer);
    if (!sp || sp.type === 'plain') return { action: 'none' };
    const ph = phase(layer, env);
    if (ph !== 'idle') return { action: 'stop' };
    if (sp.type === 'pass') {
      if (!env || !env.pass) return { action: 'pick', need: 'pass' };
      if (!env.freq) return { action: 'pick', need: 'freq' };
      return { action: 'start' };
    }
    const warn = stopWarning(layer, env);
    return warn ? { action: 'confirm', warn } : { action: 'start' };
  };

  // 'off' (not shown) | 'on' (shown) | 'live' (its decoder runs) | 'armed'
  const chipState = (layer, env, shown) => {
    const ph = phase(layer, env);
    return ph === 'live' ? 'live' : ph === 'armed' ? 'armed' : shown ? 'on' : 'off';
  };

  // The JSON body that starts a layer's job, from the same fields the tool's own tab uses (read(selector) gives the field's value as a
  // string, a checkbox as a boolean, or null when the field is not on the page). A field that is missing or not a number is left out,
  // and the server's default applies.
  const startBody = (layer, read) => {
    const num = (sel) => { const v = read ? read(sel) : null; const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : typeof v === 'number' ? v : NaN; return Number.isFinite(n) ? n : null; };
    const body = {};
    const gain = (sel) => { const g = num(sel); if (g !== null) body.gain = g; };
    switch (layer) {
      case 'aircraft':
        gain('#ad-gain');
        if (read && read('#ad-modeac') === false) body.no_modeac = true;
        break;
      case 'ais':
        gain('#ai-gain');
        break;
      case 'aprs': {
        const f = num('#ap-freq');
        if (f !== null && f > 0) body.freq_hz = Math.round(f * 1e6);
        gain('#ap-gain');
        break;
      }
      case 'sonde': {
        const mode = read ? read('#sd-mode') : null;
        if (mode === 'freq') {
          const f = num('#sd-freq');
          if (f !== null && f > 0) body.freq_hz = Math.round(f * 1e6);
        } else if (mode === 'scan') {
          body.scan = true;
          const d = num('#sd-dwell');
          body.dwell_s = d !== null && d > 0 ? d : 3;
        }
        gain('#sd-gain');
        break;
      }
      default:
        break;
    }
    return body;
  };

  // Start / stop the thing behind a layer. deps = {api(path, method, body), read(selector), satArm(), satCancel()} so a test can drive it.
  const start = (layer, deps) => {
    const sp = spec(layer);
    if (!sp || sp.type === 'plain') return Promise.resolve(null);
    if (sp.type === 'pass') return Promise.resolve(deps.satArm());
    return deps.api(sp.job, 'POST', startBody(layer, deps.read));
  };
  const stop = (layer, deps) => {
    const sp = spec(layer);
    if (!sp || sp.type === 'plain') return Promise.resolve(null);
    if (sp.type === 'pass') return Promise.resolve(deps.satCancel());
    return deps.api('stop', 'POST');
  };

  // The page's own state, read from the globals the other tools keep (S.status in app.js, SATAUTO and SAT in satauto.js / sat.js).
  const env = () => {
    const st = typeof S !== 'undefined' && S && S.status ? S.status.state : 'idle';
    const sa = typeof SATAUTO !== 'undefined' && SATAUTO && SATAUTO.st ? SATAUTO.st.state : 'idle';
    let freq = false;
    try { freq = typeof satFreq === 'function' && satFreq() > 0; } catch (_) { freq = false; }
    return { state: st || 'idle', satauto: sa || 'idle', pass: !!MapData.satPass(), freq };
  };

  const openTool = (layer) => {
    const sp = spec(layer);
    if (!sp || !sp.tool || typeof Nav === 'undefined' || !Nav || typeof Nav.open !== 'function') return false;
    Nav.open(sp.tool[0], sp.tool[1]);
    return true;
  };

  // What the info box offers for a kind of object: track (follow it), open (the layer whose tool to open), zoom.
  const actions = (kind) => {
    switch (kind) {
      case 'aircraft': case 'aprs': case 'ais': case 'sonde': case 'sat': return { track: true, open: kind, zoom: false };
      case 'burst': case 'landing': return { track: false, open: 'sonde', zoom: true };
      case 'cell': return { track: false, open: 'cells', zoom: true };
      case 'airport': case 'me': return { track: false, open: null, zoom: true };
      default: return { track: false, open: null, zoom: false };
    }
  };

  // ---- airports ----
  // Raw records are [icao, iata, name, lat, lon, elevation_ft | null, size]; the list is made once, large airports first.
  const airports = (raw) => {
    const out = [];
    for (const r of Array.isArray(raw) ? raw : []) {
      if (!Array.isArray(r) || typeof r[0] !== 'string' || !mapNum(r[3]) || !mapNum(r[4]) || Math.abs(r[3]) > 90 || Math.abs(r[4]) > 180) continue;
      out.push({ icao: r[0], iata: typeof r[1] === 'string' ? r[1] : '', name: typeof r[2] === 'string' ? r[2] : '', lat: r[3], lon: r[4], elev: mapNum(r[5]) ? r[5] : null, large: r[6] === 1 });
    }
    return out.sort((a, b) => (b.large - a.large) || (a.icao < b.icao ? -1 : a.icao > b.icao ? 1 : 0));
  };
  let airportCache = null;
  const airportList = () => {
    if (!airportCache) airportCache = airports(typeof AIRPORTS !== 'undefined' ? AIRPORTS : []);
    return airportCache;
  };
  // The airport nearest to a position: {ap, km, bearing}, or null when the list is empty or the nearest is farther than maxKm (1500).
  const nearestAirport = (lat, lon, list, maxKm) => {
    if (!mapNum(lat) || !mapNum(lon) || !list || !list.length) return null;
    let best = null, bd = Infinity;
    for (const a of list) {
      if (Math.abs(a.lat - lat) * 111 > bd) continue; // the north-south gap alone is already longer than the best so far
      const d = MapMath.distKm(lat, lon, a.lat, a.lon);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best || bd > (maxKm || 1500)) return null;
    return { ap: best, km: bd, bearing: MapMath.bearing(lat, lon, best.lat, best.lon) };
  };
  const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const compass = (deg) => (mapNum(deg) ? COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8] : '');

  // ---- cell towers (the contract of GET /api/cells/sites) ----
  const MAX_SITES = 3000;
  const cellSites = (j) => {
    if (!j || !Array.isArray(j.sites)) return null;
    const sites = [];
    for (const s of j.sites) {
      if (sites.length >= MAX_SITES) break;
      if (!s || !mapHasPos(s)) continue;
      sites.push({
        id: String(s.id !== undefined && s.id !== null ? s.id : sites.length), tech: typeof s.tech === 'string' ? s.tech : '', plmn: typeof s.plmn === 'string' ? s.plmn : '',
        operator: typeof s.operator === 'string' ? s.operator : '', country: typeof s.country === 'string' ? s.country : '', lat: s.lat, lon: s.lon,
        distKm: mapNum(s.distance_km) ? s.distance_km : null, bearing: mapNum(s.bearing_deg) ? s.bearing_deg : null, level: mapNum(s.level_dbfs) ? s.level_dbfs : null,
        last: typeof s.last_seen === 'string' ? s.last_seen : '', source: typeof s.source === 'string' ? s.source : '',
        provider: typeof s.provider === 'string' ? s.provider : '', accuracy: mapNum(s.accuracy_m) && s.accuracy_m > 0 ? s.accuracy_m : null,
      });
    }
    // The licence text of the position database(s) behind the towers (CC BY-SA data must be credited where it is shown): plain text only.
    const attribution = Array.isArray(j.attribution) ? j.attribution.filter((a) => typeof a === 'string' && a.trim()).slice(0, 4).map((a) => a.trim().slice(0, 400)) : [];
    return { sites, attribution, home: j.home && mapHasPos(j.home) ? { lat: j.home.lat, lon: j.home.lon } : null };
  };
  const OP_COLORS = ['#e6194b', '#3cb44b', '#4aa3ff', '#f58231', '#b36bff', '#2fd3e8', '#f032e6', '#bfef45', '#fabed4', '#3aa89a', '#dcbeff', '#c28a4a'];
  // The operator of a tower, else its network code (PLMN) when the name is not known, else ''.
  const operatorKey = (s) => (s && (s.operator || s.plmn)) || '';
  const normKey = (key) => String(key || '').trim().toLowerCase();
  const keyHash = (key) => { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  // The colour of one operator on its own: the same text always gives the same colour (grey for no name).
  const operatorColor = (key) => { key = normKey(key); return key ? OP_COLORS[keyHash(key) % OP_COLORS.length] : '#9aa4b5'; };
  // Colours for the operators of a list of towers: each gets the colour its name hashes to, or the next free one, so that the operators on
  // the map never share a colour (up to 12 of them). The same set of operators always gets the same colours. Map: lower-case key -> colour.
  const operatorColors = (sites) => {
    const keys = [...new Set((sites || []).map((s) => normKey(operatorKey(s))))].filter(Boolean).sort();
    const out = new Map(), used = new Set();
    for (const k of keys) {
      let i = keyHash(k) % OP_COLORS.length;
      for (let n = 0; n < OP_COLORS.length && used.has(i); n++) i = (i + 1) % OP_COLORS.length;
      used.add(i);
      out.set(k, OP_COLORS[i]);
    }
    out.set('', '#9aa4b5');
    return out;
  };
  // [{key, name, color, n}] for the legend, most towers first
  const operators = (sites) => {
    const colors = operatorColors(sites), m = new Map();
    for (const s of sites || []) {
      const k = normKey(operatorKey(s));
      const e = m.get(k) || { key: k, name: operatorKey(s), color: colors.get(k), n: 0 };
      e.n++;
      m.set(k, e);
    }
    return [...m.values()].sort((a, b) => b.n - a.n || (a.key < b.key ? -1 : 1));
  };

  // ---- the one-line summary and small formatting helpers ----
  // counts: layer -> number or null (null / 0 / negative: nothing to say). Returns [{layer, n}] in a fixed order.
  const summary = (counts) => SUMMARY.filter((l) => counts && mapNum(counts[l]) && counts[l] > 0).map((l) => ({ layer: l, n: counts[l] }));
  const fmtCount = (n) => (!mapNum(n) || n < 0 ? '' : n < 1000 ? String(Math.round(n)) : n < 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(n / 1000) + 'k');
  // length of a trail [{lat, lon}] in km
  const trailKm = (tr) => {
    let km = 0;
    for (let i = 1; tr && i < tr.length; i++) km += MapMath.distKm(tr[i - 1].lat, tr[i - 1].lon, tr[i].lat, tr[i].lon);
    return km;
  };
  // The selected pass at time `now` (ms): {state: 'soon'|'up'|'done', secs: seconds to the next change (or since it ended), aos, los, peak, dur, from, to}
  const passInfo = (p, now) => {
    if (!p) return null;
    const aos = Date.parse(p.aos), los = Date.parse(p.los);
    if (!Number.isFinite(aos) || !Number.isFinite(los)) return null;
    const state = now < aos ? 'soon' : now <= los ? 'up' : 'done';
    const secs = Math.round(state === 'soon' ? (aos - now) / 1000 : state === 'up' ? (los - now) / 1000 : (now - los) / 1000);
    return { state, secs, aos, los, peak: mapNum(p.max_el_deg) ? p.max_el_deg : null, dur: mapNum(p.duration_s) ? p.duration_s : null, from: p.aos_dir || '', to: p.los_dir || '' };
  };
  // The position to follow for an object of a kind (null when it has none).
  const followPos = (kind, o) => {
    if (!o) return null;
    if (kind === 'sonde') {
      if (mapHasPos(o)) return { lat: o.lat, lon: o.lon };
      const tr = o._track || [];
      return tr.length ? { lat: tr[tr.length - 1].lat, lon: tr[tr.length - 1].lon } : null;
    }
    if (kind === 'aircraft' || kind === 'aprs' || kind === 'ais' || kind === 'sat') return mapHasPos(o) ? { lat: o.lat, lon: o.lon } : null;
    return null;
  };

  return { LAYERS, LIVE, PLACES, spec, layerOfJob, phase, stopWarning, press, chipState, startBody, start, stop, env, openTool, actions, airports, airportList,
    nearestAirport, compass, cellSites, operatorKey, operatorColor, operatorColors, operators, summary, fmtCount, trailKm, passInfo, followPos, MAX_SITES };
})();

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
    // the towers the Cells tool placed: only while the endpoint exists (a 404 hides the layer for good), through window.CellSites when it is there
    cells: { layers: ['cells'], every: 10000, get: (signal) => MapCells.get(signal), apply: (j) => MapCells.apply(j), skip: () => MapCells.state() === 'no' },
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
  abortAll() { for (const s of Object.values(this.src)) if (s.ctl) { try { s.ctl.abort(); } catch (_) { /* ignore */ } s.ctl = null; } MapCells.abort(); },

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
    try { p = d.get ? d.get(ctl ? ctl.signal : undefined) : mapGet(d.path(), ctl ? ctl.signal : undefined); } catch (_) { p = Promise.reject(new Error('request')); }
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

// ======================================================================================================================
// Mobile cell towers from the Cells tool (GET /api/cells/sites, or window.CellSites.fetch() when cells.js offers it). The endpoint may not
// exist (another build, the browser edition): the first answer decides. A 404 or an answer that is not the contract hides the Cells chip.
// ======================================================================================================================
const MapCells = {
  avail: null, // null = not asked yet, true = the endpoint answered, false = it is not there
  sites: [], attribution: [], colors: new Map(), at: 0, busy: false, ctl: null, retryAt: 0, listening: false,
  hook() { return typeof window !== 'undefined' && !!window.CellSites && typeof window.CellSites.fetch === 'function'; },
  // 'yes' | 'no' | 'unknown'. A page that has the CellSites helper is taken to have the endpoint.
  state() { return this.avail === true ? 'yes' : this.avail === false ? 'no' : this.hook() ? 'yes' : 'unknown'; },
  get(signal) {
    const p = this.hook() ? Promise.resolve().then(() => window.CellSites.fetch()) : mapGet('cells/sites', signal);
    return p.catch((e) => {
      if (e && (/HTTP 404/.test(String(e.message)) || e.name === 'SyntaxError') && !this.hook()) this.avail = false; // no such endpoint, or not JSON
      throw e;
    });
  },
  apply(j) {
    const r = MapCtl.cellSites(j);
    if (!r) { if (this.avail === null && !this.hook()) this.avail = false; return; }
    this.avail = true;
    this.sites = r.sites;
    this.attribution = r.attribution;
    this.colors = MapCtl.operatorColors(r.sites);
    this.at = Date.now();
    this.listen();
  },
  // The Cells tool tells when its list of towers changed (a lookup finished): ask again at once instead of after 10 s.
  listen() {
    if (this.listening || !this.hook() || typeof window.CellSites.onChange !== 'function') return;
    this.listening = true;
    window.CellSites.onChange(() => { const src = MapData.src.cells; if (src) src.next = 0; MapData.views.forEach((v) => v.invalidate()); });
  },
  // The one question that decides whether the chip exists; asked while a map is on screen, at most once a half minute after a failure.
  probe(done) {
    if (this.busy || this.state() !== 'unknown' || Date.now() < this.retryAt) return;
    this.busy = true;
    let ctl = null;
    try { ctl = new AbortController(); } catch (_) { /* ignore */ }
    const mine = this.ctl = ctl || {};
    this.get(ctl ? ctl.signal : undefined).then((j) => { if (this.ctl === mine) this.apply(j); })
      .catch((e) => { if (!e || e.name !== 'AbortError') this.retryAt = Date.now() + 30000; })
      .then(() => { if (this.ctl === mine) { this.ctl = null; this.busy = false; done(); } });
  },
  abort() {
    if (this.ctl && this.ctl.abort) { try { this.ctl.abort(); } catch (_) { /* ignore */ } }
    this.ctl = null; this.busy = false;
  },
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
  mapChain('satauto', () => MapView.syncBars());
  SDR.onStatus.push(() => MapView.syncBars());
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
const MAP_COL = { aircraft: '#ffb84a', aprs: '#46d19a', sonde: '#ff6b6b', ais: '#4aa3ff', sat: '#d98cff', me: '#ffffff', ring: '#ffd24a', airport: '#a9bcd6' };
const MAP_LAYERS = ['aircraft', 'ais', 'sonde', 'aprs', 'sat', 'airports', 'cells', 'me', 'rings', 'heat'];
const MAP_LAYER_KEYS = { aircraft: 'map.layer.aircraft', aprs: 'map.layer.aprs', sonde: 'map.layer.sonde', ais: 'map.layer.ais', sat: 'map.layer.sat', airports: 'map.layer.airports', cells: 'map.layer.cells', me: 'map.layer.me', rings: 'map.layer.rings', heat: 'map.layer.heat' };
const MAP_LAYER_DEFAULT = { aircraft: true, aprs: true, sonde: true, ais: true, sat: true, airports: true, cells: true, me: true, rings: true, heat: false };
const MAP_AIRPORT_ZOOM = 6; // airports are drawn, with their ICAO code, from this zoom
const MAP_RINGS_KM = [25, 50, 100, 200];
const MAP_ZOOM_MIN = 1, MAP_ZOOM_MAX = 18;

const MapView = {
  offline: false,
  count: 0,
  internals: { MapMath, MapData, MapHeat, MapCoast },
  redrawAll() { mapInvalidateAll(); },
  syncBars() { MapData.views.forEach((v) => { if (v.syncBar) v.syncBar(); }); }, // the status of the job changed: the chips follow
  setOffline(on) {
    this.offline = !!on;
    Store.set('map.offline', this.offline ? '1' : '0');
    if (this.offline) { MapCoast.last = 0; }
    mapInvalidateAll();
    MapData.views.forEach((v) => v.syncControls());
  },
  // attach(containerEl, {layers, layerBar, heat, persist}) -> the view, or null when the container is not usable.
  //   layers    {aircraft: true, ...}: which layers are on (the others keep their defaults)
  //   layerBar  an element to put the layer chip bar in (chips with a live count and a start/stop button); true (default) = inside the
  //             container, above the map; false = none
  //   summary   an element for the one-line "what is on the map" (default: under the chips); legend: an element for the cell operator colours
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
  const attrCells = mapEl('div', 'map-attr-cells', ''); // credit for the tower position database, when it asks for one
  attrCells.hidden = true;
  attr.appendChild(attrLink); attr.appendChild(attrNe); attr.appendChild(attrCells);
  const note = mapEl('div', 'map-note', '');
  note.hidden = true;
  note.setAttribute('role', 'status');
  const info = mapEl('div', 'map-info');
  info.hidden = true;
  const infoHead = mapEl('div', 'map-info-h', '');
  const infoX = mapEl('button', 'map-info-x', '×');
  infoX.type = 'button'; infoX.title = t('map.close'); infoX.setAttribute('aria-label', t('map.close'));
  const infoBody = mapEl('dl', 'kv map-kv');
  const infoAct = mapEl('div', 'map-act');
  info.appendChild(infoX); info.appendChild(infoHead); info.appendChild(infoBody); info.appendChild(infoAct);
  [canvas, ctlBox, note, info, attr].forEach((e) => wrap.appendChild(e));
  // the layer bar sits above the map (inside the container) unless the caller gave another element for it
  const barOn = opts.layerBar !== false;
  const barHost = barOn ? (opts.layerBar && opts.layerBar.appendChild ? opts.layerBar : container) : null;
  const barEl = barOn ? mapEl('div', 'mc-host') : null;
  if (barEl && barHost === container) container.appendChild(barEl);
  container.appendChild(wrap);
  if (barEl && barHost !== container) barHost.appendChild(barEl);

  // ---- state ----
  const inst = {
    canvas, layers, lat: 46.17, lon: 21.3, zoom: 3, w: 0, h: 0, hits: [], sel: null, dirty: false, raf: 0, dead: false, inView: true,
    frames: 0, errs: 0, lastErr: '', movedAt: 0, follow: null, airportsInView: -1, heatAt: 0,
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
    if (inst.follow) { sx = inst.w / 2; sy = inst.h / 2; } // following an object: it stays in the middle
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
    if (inst.follow) stopFollow(); // moving the map by hand ends tracking
    const z = inst.zoom;
    const cx = MapMath.lonToX(inst.lon, z) - dx, cy = MapMath.latToY(inst.lat, z) - dy;
    inst.lon = MapMath.wrapLon(MapMath.xToLon(cx, z));
    inst.lat = MapMath.clampLat(MapMath.yToLat(MapMath.clamp(cy, 0, MapMath.world(z)), z));
    moved(); saveSoon(); inst.invalidate();
  }
  function centreOnMe() {
    const h = MapData.home;
    if (!h.set) { showNote(t('map.me.none')); return; }
    if (inst.follow) stopFollow();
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

  // ---- layers: the chip bar (mapctlBar), the switches, tracking ----
  // user = true when a person pressed a chip: that is remembered (persist); a call from code is not
  inst.setLayer = (name, on, user) => {
    layers[name] = !!on;
    if (user && persist) Store.set('map.layers', JSON.stringify(layers));
    if (name === 'heat') MapHeat.resKey = '';
    if (name === 'cells' && on) MapCells.at = 0;
    syncHeatBoxes();
    if (barUi) barUi.sync(true);
    inst.invalidate();
  };
  let barUi = null;
  function stopFollow() {
    if (!inst.follow) return;
    inst.follow = null;
    if (inst.sel) fillInfo(inst.sel);
    if (barUi) barUi.sync(true);
  }
  inst.stopFollow = stopFollow;

  // ---- history controls ----
  const heatUi = opts.heat && opts.heat.appendChild ? mapHeatControls(opts.heat, inst) : null;
  function syncHeatBoxes() { if (heatUi) heatUi.sync(); }
  // called by the poller while this map is on screen: the history is fetched once the view has stood still for a moment
  inst.tick = () => {
    if (heatUi) MapHeat.fetchStats(() => heatUi.sync());
    if (layers.heat && Date.now() - inst.movedAt > 400 && (!inst.follow || Date.now() - inst.heatAt > 5000)) { // following a moving object: the history is asked for at most every 5 s
      inst.heatAt = Date.now();
      MapHeat.fetch(view(), () => { MapView.redrawAll(); if (heatUi) heatUi.sync(); });
    }
    if (barOn) MapCells.probe(() => { if (barUi) barUi.sync(true); inst.invalidate(); }); // does the Cells endpoint exist? decides whether the Cells chip is shown
  };
  inst.syncControls = () => {
    bOff.setAttribute('aria-pressed', MapView.offline ? 'true' : 'false');
    bOff.classList.toggle('on', MapView.offline);
    bMe.disabled = false;
    if (heatUi) heatUi.sync();
    if (barUi) barUi.sync(true);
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
    if (!inst.isShown()) return; // the map card exists from the start of the page: ask for tiles only when it is on screen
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

  function addHit(kind, x, y, r, obj, key, pri) { inst.hits.push({ kind, x, y, r, obj, key, pri: pri || 0 }); } // pri < 0: loses a tie to an aircraft or a ship

  // an airport marker with its ICAO code; the labels are placed large airports first and skipped where they would overlap
  function drawAirports(ctx, v, P) {
    if (v.zoom < MAP_AIRPORT_ZOOM) { inst.airportsInView = -1; return; }
    const boxes = [];
    let n = 0, labels = 0;
    for (const a of MapCtl.airportList()) {
      const x = P.x(a.lon), y = P.y(a.lat);
      if (x < -8 || x > v.w + 8 || y < -8 || y > v.h + 8) continue;
      n++;
      ctx.beginPath(); ctx.arc(x, y, a.large ? 4 : 3, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(11,14,20,0.8)'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = MAP_COL.airport; ctx.stroke();
      if (a.large) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 2 * Math.PI); ctx.fillStyle = MAP_COL.airport; ctx.fill(); }
      addHit('airport', x, y, 9, a, a.icao, -5);
      if (labels < 250) {
        const bx = { x0: x + 6, y0: y - 6, x1: x + 6 + Math.max(24, a.icao.length * 7.5), y1: y + 6 };
        if (!boxes.some((b) => b.x0 < bx.x1 && b.x1 > bx.x0 && b.y0 < bx.y1 && b.y1 > bx.y0)) { boxes.push(bx); label(ctx, a.icao, x + 6, y, MAP_COL.airport); labels++; }
      }
    }
    inst.airportsInView = n;
  }

  // cell towers: a small triangle in the colour of the operator
  function drawCells(ctx, v, P) {
    if (MapCells.state() !== 'yes') return 0;
    let n = 0;
    for (const sc of MapCells.sites) {
      const x = P.x(sc.lon), y = P.y(sc.lat);
      if (x < -12 || x > v.w + 12 || y < -12 || y > v.h + 12) continue;
      n++;
      const col = MapCells.colors.get(MapCtl.operatorKey(sc).trim().toLowerCase()) || '#9aa4b5';
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y + 4); ctx.lineTo(x - 5, y + 4); ctx.closePath();
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.stroke();
      if (v.zoom >= 11) label(ctx, MapCtl.operatorKey(sc) || sc.tech, x + 8, y, col);
      addHit('cell', x, y, 11, sc, sc.id, -2);
    }
    return n;
  }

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
      for (const [id, tr] of MapData.trails) {
        if (!MapData.air.has(id)) continue;
        const mine = inst.sel && inst.sel.kind === 'aircraft' && inst.sel.key === id; // the selected aircraft: its path stands out
        poly(ctx, tr, P, MAP_COL.aircraft, mine ? 3.2 : 2, null, mine ? 1 : 0.55);
      }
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

  // the object behind a selection (the poller replaces the objects, so it is looked up again each time)
  function selObj(kind, key) {
    switch (kind) {
      case 'aircraft': return MapData.air.get(key);
      case 'aprs': return MapData.aprs.get(key);
      case 'ais': return MapData.ais.get(key);
      case 'sonde': return MapData.sonde.get(key);
      case 'sat': return MapData.satPass() && MapData.sat.now && String(MapData.sat.now.norad) === key ? MapData.sat.now : null;
      default: return null;
    }
  }
  // tracking: the map centre goes to the object before each drawing; a drag, the arrow keys or closing the box end it
  function applyFollow() {
    if (!inst.follow) return;
    const p = MapCtl.followPos(inst.follow.kind, selObj(inst.follow.kind, inst.follow.key));
    if (!p) return;
    inst.lat = MapMath.clampLat(p.lat); inst.lon = MapMath.wrapLon(p.lon);
  }
  function drawSelection(ctx) {
    if (!inst.sel) return;
    const h = inst.hits.find((q) => q.kind === inst.sel.kind && q.key === inst.sel.key);
    if (!h) return;
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(12, h.r), 0, 2 * Math.PI); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(12, h.r), 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  function draw() {
    if (inst.dead) return;
    try {
      const ctx = fit();
      if (!ctx) return;
      inst.frames++;
      applyFollow();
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
      if (layers.airports) drawAirports(ctx, v, P); else inst.airportsInView = -1;
      let n = layers.cells ? drawCells(ctx, v, P) : 0;
      n += drawObjects(ctx, v, P);
      if (layers.me && home.set) drawMe(ctx, P, home);
      drawSelection(ctx);
      drawScale(ctx, v);
      attrNe.textContent = useTiles ? '' : ' · ' + t('map.attr.ne');
      const credit = layers.cells && MapCells.state() === 'yes' ? MapCells.attribution.join(' ') : '';
      if (attrCells.textContent !== credit) { attrCells.textContent = credit; attrCells.hidden = !credit; }
      const msg = MapView.offline ? t('map.tiles.off') : !useTiles ? t('map.tiles.down') : '';
      const empty = n === 0 && !(layers.heat && MapHeat.res && MapHeat.res.cells && MapHeat.res.cells.length);
      if (Date.now() >= noteUntil) {
        const txt = msg || (empty ? t('map.empty') : '');
        note.textContent = txt; note.hidden = !txt;
      }
      refreshInfo();
      if (barUi) barUi.sync(false);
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
  const mkAct = (icon, onClick) => {
    const b = mapEl('button', 'map-act-btn');
    b.type = 'button';
    const ic = mapctlIcon(icon);
    if (ic) b.appendChild(ic);
    const lab = mapEl('span', 'map-act-t', '');
    b.appendChild(lab);
    b.addEventListener('click', onClick);
    infoAct.appendChild(b);
    return { b, lab };
  };
  const actTrack = mkAct('locate', () => { if (inst.sel) toggleFollow(); });
  const actOpen = mkAct('open', () => { if (inst.sel) MapCtl.openTool(MapCtl.actions(inst.sel.kind).open); });
  const actZoom = mkAct('plus', () => { if (inst.sel && inst.sel.obj) zoomToSel(); });
  function selPos(sel) {
    const o = sel.obj;
    if (sel.kind === 'burst') return o._burst;
    if (sel.kind === 'landing') return o._landing;
    if (sel.kind === 'me') return MapData.home.set ? MapData.home : null;
    return mapHasPos(o) ? o : null;
  }
  function zoomToSel() {
    const p = selPos(inst.sel);
    if (!p || !mapHasPos(p)) return;
    stopFollow();
    inst.setView(p.lat, p.lon, Math.max(inst.zoom, 11));
  }
  function toggleFollow() {
    const sel = inst.sel;
    if (!sel || !MapCtl.actions(sel.kind).track) return;
    if (inst.follow) { stopFollow(); return; }
    inst.follow = { kind: sel.kind, key: sel.key };
    viewKnown = true;
    fillInfo(sel);
    if (barUi) barUi.sync(true);
    inst.invalidate();
  }
  function fillActions(sel) {
    const a = MapCtl.actions(sel.kind);
    const following = !!inst.follow && inst.follow.kind === sel.kind && inst.follow.key === sel.key;
    actTrack.b.hidden = !a.track;
    actTrack.lab.textContent = t(following ? 'map.act.untrack' : 'map.act.track');
    actTrack.b.setAttribute('aria-pressed', following ? 'true' : 'false');
    actTrack.b.classList.toggle('on', following);
    const canOpen = !!a.open && !!MapCtl.spec(a.open).tool;
    actOpen.b.hidden = !canOpen;
    actOpen.lab.textContent = t('map.act.open');
    actZoom.b.hidden = !a.zoom || !selPos(sel);
    actZoom.lab.textContent = t('map.act.zoom');
    infoAct.hidden = actTrack.b.hidden && actOpen.b.hidden && actZoom.b.hidden;
  }
  function fillInfo(sel) {
    const o = sel.obj;
    infoBody.textContent = '';
    const row = (k, v) => { if (v !== undefined && v !== null && v !== '') kvRow(t(k), String(v)); };
    const pos = (x) => (mapHasPos(x) ? mapPos(x.lat, x.lon) : null);
    const nearest = (p) => { // the airport nearest to a position, with distance and direction
      if (!mapHasPos(p)) return;
      const r = MapCtl.nearestAirport(p.lat, p.lon, MapCtl.airportList());
      if (r) row('map.f.airport', t('map.airport.near', r.ap.icao, r.ap.name, Units.dist(r.km), MapCtl.compass(r.bearing)));
    };
    switch (sel.kind) {
      case 'aircraft': {
        infoHead.textContent = t('map.i.aircraft', o.callsign || o.icao);
        row('map.f.callsign', o.callsign); row('map.f.origin', [o.airline || o.reg, o.country].filter(Boolean).join(' · '));
        row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.alt_ft) ? Units.alt(o.alt_ft) : null);
        row('map.f.speed', mapNum(o.speed_kt) ? Units.speed(o.speed_kt) : null); row('map.f.course', mapNum(o.heading) ? Math.round(o.heading) + '°' : null);
        row('map.f.vrate', mapNum(o.vrate_fpm) ? Units.vrate(o.vrate_fpm) : null); row('map.f.squawk', o.squawk); row('map.f.emerg', o.emergency);
        const tr = MapData.trails.get(o.icao);
        row('map.f.trail', tr && tr.length > 1 ? t('map.trail', tr.length, Units.dist(MapCtl.trailKm(tr))) : null);
        nearest(o);
        row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        break;
      }
      case 'aprs':
        infoHead.textContent = t('map.i.aprs', o.call);
        row('map.f.pos', pos(o)); row('map.f.type', o.type); row('map.f.alt', mapNum(o.alt_m) ? Units.altM(o.alt_m) : null);
        row('map.f.speed', mapNum(o.speed_kmh) ? Units.speedKmh(o.speed_kmh) : null); row('map.f.course', mapNum(o.course) ? o.course + '°' : null);
        row('map.f.path', Array.isArray(o.path) ? o.path.join(', ') : null); row('map.f.comment', o.comment || o.info);
        nearest(o);
        row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
        break;
      case 'sonde': case 'burst': case 'landing': {
        const title = sel.kind === 'burst' ? 'map.i.burst' : sel.kind === 'landing' ? 'map.i.landing' : 'map.i.sonde';
        infoHead.textContent = t(title, o.serial);
        if (sel.kind === 'burst' && o._burst) {
          row('map.f.pos', mapPos(o._burst.lat, o._burst.lon)); row('map.f.max', Units.altM(o._burst.alt)); row('map.f.basis', t('map.burst.basis'));
          nearest(o._burst);
        } else if (sel.kind === 'landing' && o._landing) {
          row('map.f.pos', mapPos(o._landing.lat, o._landing.lon)); row('map.f.in', Math.round(o._landing.seconds / 60) + ' min'); row('map.f.basis', t('map.landing.basis'));
          nearest(o._landing);
        } else {
          row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.alt_m) ? Units.altM(o.alt_m) : null);
          const sk = 'map.sonde.state.' + o.state; row('map.f.state', o.state && t(sk) !== sk ? t(sk) : null);
          row('map.f.vrate', mapNum(o.climb_ms) ? Units.vrate(o.climb_ms / 0.00508) : null); row('map.f.speed', mapNum(o.speed_ms) ? Units.speedKmh(o.speed_ms * 3.6) : null);
          row('map.f.max', mapNum(o.max_alt_m) && o.max_alt_m > 0 ? Units.altM(o.max_alt_m) : null); row('map.f.freq', mapNum(o.freq_hz) ? (o.freq_hz / 1e6).toFixed(3) + ' MHz' : null);
          row('map.f.batt', mapNum(o.batt_v) ? o.batt_v.toFixed(1) + ' V' : null); nearest(o); row('map.f.range', fromHome(o)); row('map.f.last', mapAgo(o.last));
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
      case 'sat': {
        infoHead.textContent = t('map.i.sat', o.name);
        const pi = MapCtl.passInfo(MapData.satPass(), Date.now()); // the pass chosen on the Satellites tab
        if (pi) {
          const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          row('map.f.pass', pi.state === 'soon' ? t('map.pass.soon', mapctlDur(pi.secs)) : pi.state === 'up' ? t('map.pass.up', mapctlDur(pi.secs)) : t('map.pass.done', mapctlDur(pi.secs)));
          row('map.f.rises', clock(pi.aos)); row('map.f.sets', clock(pi.los)); row('map.f.peak', pi.peak !== null ? Math.round(pi.peak) + '°' : null);
          row('map.f.dir', pi.from && pi.to ? t('map.pass.dir', pi.from, pi.to) : null);
        }
        row('map.f.pos', pos(o)); row('map.f.alt', mapNum(o.altKm) ? Units.altM(o.altKm * 1000) : null); row('map.f.el', mapNum(o.el) ? Math.round(o.el) + '°' : null);
        break;
      }
      case 'airport':
        infoHead.textContent = t('map.i.airport', o.icao);
        row('map.f.name', o.name); row('map.f.iata', o.iata); row('map.f.size', t(o.large ? 'map.airport.large' : 'map.airport.medium'));
        row('map.f.elev', mapNum(o.elev) ? Units.alt(o.elev) : null); row('map.f.pos', pos(o)); row('map.f.range', fromHome(o)); row('map.f.source', t('map.airport.src'));
        break;
      case 'cell': {
        infoHead.textContent = t('map.i.cell', MapCtl.operatorKey(o) || o.id);
        row('map.f.operator', o.operator || t('map.cell.unknown')); row('map.f.plmn', o.plmn); row('map.f.tech', o.tech.toUpperCase()); row('map.f.country', o.country);
        row('map.f.range', o.distKm !== null ? Units.dist(o.distKm) : fromHome(o));
        row('map.f.bearing', o.bearing !== null ? Math.round(o.bearing) + '° ' + MapCtl.compass(o.bearing) : null);
        row('map.f.level', o.level !== null ? o.level.toFixed(0) + ' dBFS' : null); row('map.f.pos', pos(o)); nearest(o);
        row('map.f.last', mapAgo(o.last)); row('map.f.source', o.source === 'lookup' ? t('map.cell.src') : o.source);
        row('map.f.provider', o.provider); row('map.f.accuracy', o.accuracy !== null ? '± ' + Units.dist(o.accuracy / 1000) : null);
        break;
      }
      case 'me':
        infoHead.textContent = t('map.i.me'); row('map.f.pos', pos(o)); nearest(o);
        break;
      default:
        break;
    }
    fillActions(sel);
  }
  function refreshInfo() {
    if (!inst.sel) return;
    const cur = inst.hits.find((h) => h.kind === inst.sel.kind && h.key === inst.sel.key);
    if (!cur) { closeInfo(); return; }
    inst.sel.obj = cur.obj;
    fillInfo(inst.sel);
  }
  function openInfo(h) {
    if (inst.follow && !(inst.follow.kind === h.kind && inst.follow.key === h.key)) inst.follow = null; // another object: tracking ends
    inst.sel = { kind: h.kind, key: h.key, obj: h.obj };
    fillInfo(inst.sel);
    info.hidden = false;
    inst.invalidate(); // the ring around it
  }
  function closeInfo() {
    inst.follow = null; inst.sel = null; info.hidden = true;
    if (barUi) barUi.sync(true);
    inst.invalidate();
  }
  infoX.addEventListener('click', closeInfo);
  inst.hitAt = (x, y) => {
    let best = null, bd = Infinity;
    for (const h of inst.hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d > h.r + 6) continue;
      const score = d - (h.pri || 0) * 0.5; // an airport or a tower (pri < 0) is up to 2.5 px farther away: an aircraft above an airport wins
      if (score < bd) { best = h; bd = score; }
    }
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
      case 'Escape': if (barUi && barUi.cancelConfirm()) break; closeInfo(); break;
      default: used = false;
    }
    if (used) e.preventDefault();
  });

  // ---- live counts for the chips and the summary ----
  inst.counts = () => {
    const pos = (m) => { let n = 0; for (const o of m.values()) if (mapHasPos(o)) n++; return n; };
    const on = (l, f) => (layers[l] ? f() : null);
    return {
      aircraft: on('aircraft', () => pos(MapData.air)), ais: on('ais', () => pos(MapData.ais)), aprs: on('aprs', () => pos(MapData.aprs)),
      sonde: on('sonde', () => { let n = 0; for (const o of MapData.sonde.values()) if (mapHasPos(o) || (o._track && o._track.length)) n++; return n; }),
      sat: on('sat', () => (MapData.satPass() && MapData.sat.now ? 1 : 0)),
      airports: on('airports', () => inst.airportsInView), cells: on('cells', () => (MapCells.state() === 'yes' ? MapCells.sites.length : null)),
    };
  };
  inst.syncBar = () => { if (barUi) barUi.sync(false); };
  inst.showNote = showNote;
  if (barEl) barUi = mapctlBar(inst, barEl, opts);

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
    if (barUi) barUi.destroy();
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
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
// The layer bar: one chip per layer with its icon, name, live count and (for a layer that has a decoder) a start/stop button.
//   * the chip itself shows or hides the layer on the map;
//   * the round button starts the decoder behind the layer, or stops it. The dongle runs one job at a time and a start replaces the job
//     that runs, so when something else is running the first press only asks ("Stops Ships") and the second press starts;
//   * a pulsing dot marks the layer whose decoder runs now; the satellite layer has an "armed" dot while a pass is waiting.
// Layers without a decoder (airports, cells, me, rings, history) are plain switches.
// ======================================================================================================================
// Icon shapes of this file (24x24, stroked); the tools' icons come from icons.js (Icons.svg). Built with createElementNS, never from markup text.
const MAPCTL_SHAPES = {
  airport: [['path', { d: 'M9 21l2-18h2l2 18' }], ['path', { d: 'M12 6v2M12 11v2M12 16v2' }]],
  rings: [['circle', { cx: 12, cy: 12, r: 2 }], ['circle', { cx: 12, cy: 12, r: 5.5 }], ['circle', { cx: 12, cy: 12, r: 9 }]],
  heat: [['path', { d: 'M12 3c1 3.2 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.3 1.3 1 2.2 2 2.2 0-3.2-1-5.2 1-8z' }]],
  open: [['path', { d: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5' }]],
  warn: [['path', { d: 'M12 4l9 16H3z' }], ['path', { d: 'M12 10v4M12 17h.01' }]],
};

function mapctlIcon(name) {
  try {
    if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') return null;
    const own = MAPCTL_SHAPES[name];
    if (!own) return typeof Icons !== 'undefined' && Icons && Icons.has(name) ? Icons.svg(name) : null;
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    for (const [tag, at] of own) {
      const e = document.createElementNS(NS, tag);
      for (const k of Object.keys(at)) e.setAttribute(k, String(at[k]));
      svg.appendChild(e);
    }
    return svg;
  } catch (_) { return null; }
}

// "45 s", "12 min", "1 h 5 min"
function mapctlDur(sec) {
  const s = Math.max(0, Math.round(sec));
  if (s < 90) return t('map.dur.s', s);
  const m = Math.round(s / 60);
  return m < 90 ? t('map.dur.m', m) : t('map.dur.h', Math.floor(m / 60), m % 60);
}

// what the buttons call: the page's own api() and the fields of the tools' tabs
function mapctlDeps() {
  return {
    api: (path, method, body) => api(path, method, body),
    read: (sel) => { const el = $(sel); return !el ? null : el.type === 'checkbox' ? !!el.checked : el.value; },
    satArm: () => (typeof satAutoArm === 'function' ? satAutoArm() : Promise.reject(new Error('pass scheduler'))),
    satCancel: () => (typeof satAutoCancel === 'function' ? satAutoCancel() : api('sat/auto/cancel', 'POST')),
  };
}

// The name of the job that a start would stop, for the "Stops ..." chip: the layer's name when there is one, else the state's own wording.
function mapctlJobName(warn) {
  if (warn.layer) return t('map.chip.' + warn.layer);
  const k = 'state.' + warn.job, v = t(k);
  return v === k ? warn.job : v.replace(/[….]+$/, '');
}

function mapctlBar(inst, host, opts) {
  const names = MapCtl.LIVE.concat(MapCtl.PLACES);
  const root = mapEl('div', 'mc-bar');
  root.setAttribute('role', 'group'); root.setAttribute('aria-label', t('map.ctl.group'));
  const liveRow = mapEl('div', 'mc-live'), placeRow = mapEl('div', 'mc-places');
  const confirm = mapEl('div', 'mc-confirm');
  confirm.hidden = true;
  const sumHost = opts.summary && opts.summary.appendChild ? opts.summary : root;
  const legendHost = opts.legend && opts.legend.appendChild ? opts.legend : null;
  const sum = mapEl('div', 'mc-sum');
  const legend = legendHost ? mapEl('div', 'mc-legend') : null;
  const busy = {};
  let pending = null, pendTimer = null, last = '', destroyed = false;

  const icon = (name, cls) => { const w = mapEl('span', cls); const ic = mapctlIcon(name); if (ic) w.appendChild(ic); return w; };
  const chips = {};
  for (const name of names) {
    const sp = MapCtl.spec(name), isLive = sp.type !== 'plain';
    const box = mapEl(isLive ? 'div' : 'button', isLive ? 'mc' : 'mc mc-pl');
    box.dataset.layer = name; box.dataset.state = 'off'; box.dataset.kind = sp.type;
    const main = isLive ? mapEl('button', 'mc-main') : box;
    main.type = 'button'; main.dataset.icoSeen = '1'; // icoSeen: the page's automatic button icons (visual.js) leave these alone
    const ico = icon(sp.icon, 'chip-ico');
    const nm = mapEl('span', 'mc-name', t('map.chip.' + name)), n = mapEl('span', 'mc-n', '');
    main.appendChild(ico); main.appendChild(nm); main.appendChild(n);
    main.addEventListener('click', () => { inst.setLayer(name, !inst.layers[name], true); });
    const c = { name, box, main, n, nm, go: null, isLive };
    if (isLive) {
      const go = mapEl('button', 'mc-go');
      go.type = 'button'; go.dataset.icoSeen = '1';
      go.appendChild(icon('play', 'mc-i-play')); go.appendChild(icon('stop', 'mc-i-stop'));
      go.addEventListener('click', () => press(name));
      box.appendChild(main); box.appendChild(go);
      c.go = go;
    }
    (isLive ? liveRow : placeRow).appendChild(box);
    chips[name] = c;
  }

  // the "Stops X" confirmation
  const cWarn = icon('warn', 'mc-warn'), cWhy = mapEl('span', 'mc-why', '');
  const cYes = mapEl('button', 'mc-yes', ''), cNo = mapEl('button', 'mc-no', '');
  cYes.type = cNo.type = 'button'; cYes.dataset.icoSeen = cNo.dataset.icoSeen = '1';
  confirm.setAttribute('role', 'group');
  [cWarn, cWhy, cYes, cNo].forEach((e) => confirm.appendChild(e));
  cYes.addEventListener('click', () => { const l = pending && pending.layer; clearPending(); if (l) doStart(l); });
  cNo.addEventListener('click', () => { clearPending(); sync(true); });

  root.appendChild(liveRow); root.appendChild(confirm); root.appendChild(placeRow);
  sumHost.appendChild(sum);
  if (legendHost) legendHost.appendChild(legend);
  host.appendChild(root);

  function clearPending() { pending = null; clearTimeout(pendTimer); pendTimer = null; }
  function fail(name, e) {
    const msg = t('map.ctl.err', t('map.chip.' + name), e && e.message ? e.message : '');
    if (inst.showNote) inst.showNote(msg);
    if (typeof showBanner === 'function') showBanner(msg);
  }
  async function doStart(name) {
    if (busy[name]) return;
    busy[name] = 'start';
    inst.setLayer(name, true, true); // a layer that is started is shown
    try { await MapCtl.start(name, mapctlDeps()); } catch (e) { fail(name, e); }
    busy[name] = null;
    sync(true);
  }
  async function doStop(name) {
    if (busy[name]) return;
    busy[name] = 'stop'; sync(true);
    try { await MapCtl.stop(name, mapctlDeps()); } catch (e) { fail(name, e); }
    busy[name] = null;
    sync(true);
  }
  function press(name) {
    if (Object.values(busy).some(Boolean)) return;
    const plan = MapCtl.press(name, MapCtl.env());
    if (plan.action === 'stop') { clearPending(); doStop(name); } else if (plan.action === 'start') { clearPending(); doStart(name); } else if (plan.action === 'confirm') {
      pending = { layer: name, job: plan.warn.job };
      clearTimeout(pendTimer);
      pendTimer = setTimeout(() => { if (!destroyed) { clearPending(); sync(true); } }, 8000); // an unanswered question goes away by itself
      sync(true);
      try { if (cYes.focus) cYes.focus(); } catch (_) { /* ignore */ }
    } else if (plan.action === 'pick') {
      const msg = t(plan.need === 'pass' ? 'map.ctl.pick.pass' : 'map.ctl.pick.freq');
      if (typeof showBanner === 'function') showBanner(msg); else if (inst.showNote) inst.showNote(msg);
      MapCtl.openTool(name); // the pass planner is where a pass and a frequency are chosen
    }
  }

  let opCache = { key: '', list: [] };
  function model() {
    const env = MapCtl.env(), counts = inst.counts();
    const m = { chips: {}, confirm: null, sum: [], legend: [], zoomHint: false };
    for (const name of names) {
      const shown = !!inst.layers[name];
      const plan = MapCtl.press(name, env);
      const cm = { shown, state: MapCtl.chipState(name, env, shown), n: counts[name] === undefined || counts[name] === null ? '' : MapCtl.fmtCount(counts[name]), hidden: false, act: plan.action, busy: busy[name] || '', warn: '' };
      if (name === 'cells') cm.hidden = MapCells.state() !== 'yes'; // no Cells endpoint: no chip
      if (name === 'airports' && shown && counts.airports === -1) cm.n = '';
      if (plan.action === 'confirm') cm.warn = mapctlJobName(plan.warn);
      m.chips[name] = cm;
    }
    if (pending) {
      const plan = MapCtl.press(pending.layer, env);
      if (plan.action === 'confirm') m.confirm = { layer: pending.layer, what: mapctlJobName(plan.warn) };
      else clearPending(); // what was in the way has ended (or the layer started by itself): nothing to ask
    }
    m.sum = MapCtl.summary(counts);
    m.zoomHint = !!inst.layers.airports && inst.zoom < MAP_AIRPORT_ZOOM;
    if (legend && inst.layers.cells && MapCells.state() === 'yes' && MapCells.sites.length) {
      const key = MapCells.at + ':' + MapCells.sites.length;
      if (opCache.key !== key) opCache = { key, list: MapCtl.operators(MapCells.sites) };
      m.legend = opCache.list.slice(0, 6).map((o) => [o.name, o.color, o.n]); m.legendMore = Math.max(0, opCache.list.length - 6);
    }
    return m;
  }

  function render(m) {
    for (const name of names) {
      const c = chips[name], cm = m.chips[name];
      c.box.hidden = cm.hidden;
      if (cm.hidden) continue;
      c.box.dataset.state = cm.state;
      c.box.dataset.busy = cm.busy;
      c.main.setAttribute('aria-pressed', cm.shown ? 'true' : 'false');
      const full = t('map.layer.' + name);
      c.main.title = t(cm.shown ? 'map.ctl.hide' : 'map.ctl.show', full) + (name === 'airports' && cm.shown && m.zoomHint ? ' - ' + t('map.ctl.zoomin') : '');
      c.main.setAttribute('aria-label', t(cm.shown ? 'map.ctl.hide' : 'map.ctl.show', full) + (cm.n ? ', ' + cm.n : ''));
      c.n.textContent = cm.n;
      if (c.go) {
        const stopping = cm.act === 'stop';
        c.go.dataset.act = stopping ? 'stop' : 'start';
        c.go.dataset.warn = cm.warn ? '1' : '';
        c.go.disabled = !!cm.busy;
        const sat = name === 'sat';
        const label = stopping ? t(sat ? 'map.ctl.cancel' : 'map.ctl.stop', t('map.chip.' + name)) : t(sat ? 'map.ctl.arm' : 'map.ctl.start', t('map.chip.' + name)) + (cm.warn ? ' (' + t('map.ctl.stops', cm.warn) + ')' : '');
        c.go.title = label; c.go.setAttribute('aria-label', label);
      }
    }
    confirm.hidden = !m.confirm;
    if (m.confirm) {
      cWhy.textContent = t('map.ctl.stops', m.confirm.what);
      confirm.setAttribute('aria-label', t('map.ctl.stops', m.confirm.what));
      cYes.textContent = t('map.ctl.go', t('map.chip.' + m.confirm.layer));
      cNo.textContent = t('map.ctl.keep');
    }
    sum.textContent = m.sum.length ? m.sum.map((e) => t('map.sum.' + e.layer + (e.n === 1 ? '.1' : ''), e.n)).join(' · ') : t('map.sum.none');
    sum.dataset.empty = m.sum.length ? '' : '1';
    if (legend) {
      legend.textContent = '';
      legend.hidden = !m.legend.length;
      if (m.legend.length) {
        legend.appendChild(mapEl('div', 'mc-legend-h', t('map.legend.h')));
        for (const [name, color, n] of m.legend) {
          const r = mapEl('div', 'mc-op');
          const dot = mapEl('span', 'mc-dot'); dot.style.background = color;
          r.appendChild(dot); r.appendChild(mapEl('span', 'mc-op-n', name || t('map.cell.unknown'))); r.appendChild(mapEl('span', 'mc-op-c', String(n)));
          legend.appendChild(r);
        }
        if (m.legendMore) legend.appendChild(mapEl('div', 'mc-op-more', t('map.legend.n', m.legendMore)));
      }
    }
  }

  function sync(force) {
    if (destroyed) return;
    const m = model(), sig = JSON.stringify(m);
    if (!force && sig === last) return;
    last = sig;
    render(m);
  }
  sync(true);
  return {
    sync,
    cancelConfirm() { if (!pending) return false; clearPending(); sync(true); return true; },
    destroy() {
      destroyed = true; clearPending();
      if (sum.parentNode) sum.parentNode.removeChild(sum);
      if (legend && legend.parentNode) legend.parentNode.removeChild(legend);
    },
    state: () => ({ busy, pending }),
  };
}

// ======================================================================================================================
// The Map sub-tab in More: a layer card (left on wide screens), the map, and the history card.
// ======================================================================================================================
ExtUI.sub('more', 'map', 'more.map', '');
const mapCardLayers = ExtUI.card({ tab: 'more', sub: 'map', side: 'aside', id: 'map-layers', title: 'map.layers.h', html: '<div id="map-chips"></div><div id="map-legend"></div><div class="hint" data-i18n="map.privacy"></div>' });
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
      // the chips sit above the map; the card at the side keeps the one-line summary, the cell operator colours and the privacy note
      MapView.tab = MapView.attach(box, { layerBar: true, summary: pick(mapCardLayers, '#map-chips') || undefined, legend: pick(mapCardLayers, '#map-legend') || undefined, heat: pick(mapCardHeat, '#map-heatbox') || undefined, persist: true });
    }
  } catch (e) { console.error(e); } // a failure here must not stop the other features from starting
});

if (typeof module !== 'undefined' && module.exports) module.exports = { MapMath, MapData, MapHeat, MapCoast, MapView, MapCtl, MapCells, mapTileCache };
