// Units: aviation (ft, kt, nm, ft/min), metric (m, km/h, km, m/s) or both ("35,000 ft (10,668 m)").
// The choice is remembered (Store 'units') and set from the selector in the header. Every function takes the value in the
// unit the radio data came in and returns text; a number that is not finite gives an en dash.
//
//   Units.alt(ft)        altitude from feet            Units.altM(m)      altitude from metres
//   Units.speed(kt)      speed from knots              Units.speedKmh(kmh) speed from km/h
//   Units.vrate(fpm)     vertical rate from ft/min     Units.dist(km)     distance from km     Units.distNm(nm) from nautical miles
//   Units.small(m)       a short length from metres (a visibility, a wavelength)  -> "450 m (1,476 ft)"
//
// A table or card that shows such values must call Units.watch(renderFn) so it redraws when the choice changes.
'use strict';

const Units = {
  mode: 'both', // aviation | metric | both
  hooks: [],
  FT: 0.3048, NM: 1.852, KT: 1.852, FPM: 0.00508,
  init() {
    const m = Store.get('units');
    if (m === 'aviation' || m === 'metric' || m === 'both') this.mode = m;
  },
  set(m) {
    if (m !== 'aviation' && m !== 'metric' && m !== 'both') return;
    this.mode = m;
    Store.set('units', m);
    this.hooks.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
  },
  watch(fn) { this.hooks.push(fn); },
  int(v) { return Math.round(v).toLocaleString('en-US'); },
  dec(v, d) { return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); },
  // Pick the aviation text, the metric text, or "aviation (metric)".
  pick(av, me) { return this.mode === 'aviation' ? av : this.mode === 'metric' ? me : av + ' (' + me + ')'; },
  alt(ft) {
    if (!Number.isFinite(ft)) return '–';
    return this.pick(this.int(ft) + ' ft', this.int(ft * this.FT) + ' m');
  },
  altM(m) {
    if (!Number.isFinite(m)) return '–';
    return this.pick(this.int(m / this.FT) + ' ft', this.int(m) + ' m');
  },
  small(m) { return this.altM(m); },
  // Short distance for a plot label: nm in aviation mode, km otherwise.
  distShort(km) { return this.mode === 'aviation' ? this.int(km / this.NM) + ' nm' : this.int(km) + ' km'; },
  // Altitude band from feet: "5,000-10,000 ft (1,524-3,048 m)"; hiFt may be undefined for an open top band ("45,000+ ft").
  band(loFt, hiFt) {
    const a = (v) => this.int(v), m = (v) => this.int(v * this.FT);
    if (hiFt === undefined || hiFt === null) return this.pick(a(loFt) + '+ ft', m(loFt) + '+ m');
    return this.pick(a(loFt) + '-' + a(hiFt) + ' ft', m(loFt) + '-' + m(hiFt) + ' m');
  },
  // Visibility from metres: "10 km", "4,000 m"; aviation and both also give statute miles for 5 km and more.
  vis(m) {
    if (!Number.isFinite(m)) return '–';
    const me = m >= 5000 ? this.dec(m / 1000, m % 1000 ? 1 : 0) + ' km' : this.int(m) + ' m';
    if (this.mode === 'metric' || m < 5000) return me;
    const mi = this.dec(m / 1609.344, 1) + ' mi';
    return this.mode === 'aviation' ? mi : me + ' (' + mi + ')';
  },
  // Pressure from hPa: aviation adds inches of mercury.
  pressure(hpa) {
    if (!Number.isFinite(hpa)) return '–';
    const inhg = this.dec(hpa / 33.8639, 2) + ' inHg';
    return this.mode === 'metric' ? this.int(hpa) + ' hPa' : this.mode === 'aviation' ? inhg : this.int(hpa) + ' hPa (' + inhg + ')';
  },
  speed(kt) {
    if (!Number.isFinite(kt)) return '–';
    return this.pick(this.int(kt) + ' kt', this.int(kt * this.KT) + ' km/h');
  },
  speedKmh(kmh) {
    if (!Number.isFinite(kmh)) return '–';
    return this.pick(this.int(kmh / this.KT) + ' kt', this.int(kmh) + ' km/h');
  },
  vrate(fpm) {
    if (!Number.isFinite(fpm)) return '–';
    const s = fpm > 0 ? '+' : '';
    return this.pick(s + this.int(fpm) + ' ft/min', s + this.dec(fpm * this.FPM, 1) + ' m/s');
  },
  dist(km) {
    if (!Number.isFinite(km)) return '–';
    return this.pick(this.int(km / this.NM) + ' nm', this.int(km) + ' km');
  },
  distNm(nm) {
    if (!Number.isFinite(nm)) return '–';
    return this.pick(this.int(nm) + ' nm', this.int(nm * this.NM) + ' km');
  },
};

Units.init();

SDR.onInit.push(() => {
  const sel = $('#units-sel');
  if (!sel) return;
  sel.value = Units.mode;
  sel.addEventListener('change', () => Units.set(sel.value));
});
