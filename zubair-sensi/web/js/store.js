// Remembers things on this phone only. Works without storage too (private windows, locked-down frames).
const KEY = 'zs.v1';
let data = {};
try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
export const store = {
  get: (k, d) => (k in data ? data[k] : d),
  set(k, v) { data[k] = v; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* stays in memory */ } return v; },
};
