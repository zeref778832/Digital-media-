'use strict';
// ====== النواة: أيقونات، API، توجيه، أدوات واجهة ======
const ICONS = {
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  store: '<path d="m2 7 4.4-4h11.2L22 7"/><path d="M2 7v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V7"/><path d="M4 12v8h16v-8"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  smartphone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
  laptop2: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M1.5 20h21l-1.5-4H3z"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  solar: '<circle cx="12" cy="5.5" r="2.5"/><path d="M12 .5v1M5.5 3l.8.8M18.5 3l-.8.8M2.5 7h1M20.5 7h1"/><path d="M3 21l2.2-9h13.6L21 21z"/><path d="M12 12v9M4 16.5h16"/>',
  memory: '<path d="M7 2h8l4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M9 6v3M12 6v3M15 6v3"/>',
  watch: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l.7-4h4.6l.7 4M9 17l.7 4h4.6l.7-4M12 10v2.3l1.5 1"/>',
  phoneacc: '<rect x="3" y="3" width="10" height="16" rx="2"/><path d="M7 16h2"/><path d="M16 10V6M20 10V6M15 10h6v2a3 3 0 0 1-6 0zM18 15v6"/>',
  laptopacc: '<rect x="2" y="4" width="14" height="10" rx="2"/><path d="M1 18h16"/><rect x="17.5" y="10" width="5" height="9" rx="2.5"/><path d="M20 10v3"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  gamepad: '<path d="M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.2 2L15 14H9l-1.8 2A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4z"/><path d="M7 10.5v3M5.5 12h3"/><circle cx="16" cy="11" r=".7"/><circle cx="18" cy="13" r=".7"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', up: '<path d="m18 15-6-6-6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>', arrow: '<path d="m12 19-7-7 7-7M19 12H5"/>', arrowr: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  package: '<path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  crown: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7z"/><path d="M5 20h14"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  sliders: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  mega: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 10 8 10 8a13.2 13.2 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  bank: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h6M9 13h6M9 17h6"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  phone2: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  laptop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
  plug: '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.41L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.41L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  chart: '<path d="M3 3v18h18M7 14l4-4 4 4 5-6"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  cube: '<path d="m21 16-9 5-9-5V8l9-5 9 5z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  image2: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  tv: '<rect x="2" y="7" width="20" height="13" rx="2"/><path d="m17 2-5 5-5-5"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-5-4.5-9-10-9z"/>',
  user2: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  verified: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.package}</svg>`;

// ====== أدوات ======
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = '٠١٢٣٤٥٦٧٨٩';
const arDigits = (s) => String(s).replace(/\d/g, (d) => AR[d]);
const nf = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const money = (n) => `${arDigits(nf(Math.round(n)))} ر.ي`;
const moneyEn = (n, cur = 'YER') => `${cur} ${nf(n)}`;
const dateAr = (s) => { if (!s) return ''; const d = new Date(s.endsWith('Z') || s.includes('T') ? s : s.replace(' ', 'T') + 'Z'); return arDigits(`${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`); };
const timeAr = (s) => { if (!s) return ''; const d = new Date(s.endsWith('Z') || s.includes('T') ? s : s.replace(' ', 'T') + 'Z'); return arDigits(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`); };
const STATUS = { pending: ['قيد الانتظار', 'wait'], accepted: ['تم قبول الطلب', 'info'], preparing: ['قيد التجهيز', 'wait'], shipped: ['تم الشحن', 'info'], delivered: ['مكتمل', 'ok'], canceled: ['ملغي', 'no'] };
const PAYST = { unverified: ['بانتظار التحقق', 'wait'], verified: ['مدفوع معتمد', 'ok'], rejected: ['دفع مرفوض', 'no'], awaiting: ['بانتظار دفع الصديق', 'info'] };
const COND = { new: 'جديد', used_excellent: 'مستعمل ممتاز', used: 'مستعمل جيد' };
const pill = (t, c = '') => c === 'pro' ? `<span class="pill pro">👑 ${esc(/^Pro/.test(t) ? 'تاجر برو' : t)}</span>` : `<span class="pill ${c}">${esc(t)}</span>`;

const S = { token: localStorage.getItem('tk') || null, user: null, unread: 0, unreadMsgs: 0, boot: null, wish: new Set(), cart: JSON.parse(localStorage.getItem('cart') || '[]') };
const saveCart = () => { localStorage.setItem('cart', JSON.stringify(S.cart)); };

async function api(path, opts = {}) {
  const o = { method: opts.method || 'GET', headers: { 'content-type': 'application/json' } };
  if (S.token) o.headers.authorization = 'Bearer ' + S.token;
  if (opts.body !== undefined) o.body = JSON.stringify(opts.body);
  let r;
  try { r = await fetch('/marketplace-api' + path, o); } catch { throw new Error('تعذّر الاتصال بالخادم'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S.token) { logout(true); }
  if (!r.ok) throw new Error(j.error || 'حدث خطأ');
  return j;
}
const post = (p, body) => api(p, { method: 'POST', body: body || {} });
const put = (p, body) => api(p, { method: 'PUT', body });
const del = (p) => api(p, { method: 'DELETE' });

function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
const guard = async (fn) => { try { return await fn(); } catch (e) { toast(e.message, true); } };
function copy(text) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).catch(() => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }).finally(() => toast('تم النسخ')); }

function modal(html, onclose) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  const close = () => { bg.remove(); onclose && onclose(); };
  bg.close = close; document.body.appendChild(bg); return bg;
}
const confirmBox = (msg) => new Promise((res) => {
  const m = modal(`<p style="font-weight:700;font-size:16px">${esc(msg)}</p><div class="row"><button class="btn d grow" id="y">تأكيد</button><button class="btn grow" id="n">إلغاء</button></div>`, () => res(false));
  $('#y', m).onclick = () => { m.remove(); res(true); }; $('#n', m).onclick = () => { m.remove(); res(false); };
});

// نافذة سؤال عن سبب (الإلغاء مثلاً)
const askReason = (title, required, hint) => new Promise((res) => {
  let done = false;
  const m = modal(`<p style="font-weight:700;font-size:16px;margin:0 0 6px">${esc(title)}</p>${hint ? `<div class="sub" style="margin-bottom:8px">${esc(hint)}</div>` : ''}<textarea class="inp" id="rsn" rows="3" placeholder="اكتب السبب هنا..." style="margin-bottom:10px"></textarea><div class="row"><button class="btn d grow" id="y">تأكيد الإلغاء</button><button class="btn grow" id="n">رجوع</button></div>`, () => { if (!done) res(null); });
  $('#y', m).onclick = () => { const v = $('#rsn', m).value.trim(); if (required && !v) return toast('سبب الإلغاء مطلوب', true); done = true; m.remove(); res(v); };
  $('#n', m).onclick = () => { done = true; m.remove(); res(null); };
});

// رفع الصور مع تصغيرها
function fileToDataUrl(file, max = 1280) {
  return new Promise((res, rej) => {
    if (file.type === 'application/pdf') { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; return r.readAsDataURL(file); }
    const img = new Image(); const u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82));
    };
    img.onerror = () => rej(new Error('تعذّر قراءة الصورة')); img.src = u;
  });
}
async function uploadFile(file) { const d = await fileToDataUrl(file); return (await post('/upload', { data: d })).url; }
function pickImage() {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf';
    i.onchange = () => i.files[0] ? guard(() => uploadFile(i.files[0])).then(res) : res(null); i.click();
  });
}

// ====== التوجيه ======
const routes = [];
const route = (re, fn) => routes.push([new RegExp('^' + re + '$'), fn]);
const go = (h) => { if (location.hash === '#' + h) render(); else location.hash = h; };
function parseHash() {
  const raw = location.hash.slice(1) || '/'; const [p, qs] = raw.split('?');
  return { path: p, q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
let _lastPath = null;
const SKEL = `<div class="skel"><div class="sk" style="height:46px;margin-bottom:14px"></div><div class="sk" style="height:150px;margin-bottom:14px"></div><div class="grid2">${'<div class="sk" style="height:210px"></div>'.repeat(4)}</div></div>`;
async function render() {
  const { path, q } = parseHash();
  if (path !== _lastPath && /^\/(product|store|categories|wishlist|orders)?\/?\d*$/.test(path)) setMain(SKEL);
  _lastPath = path;
  for (const [re, fn] of routes) {
    const m = re.exec(path);
    if (m) { try { await fn({ params: m.slice(1), q }); } catch (e) { setMain(`<div class="empty">${ic('alert')}<br>${esc(e.message)}</div>`); } shell(path); window.scrollTo(0, 0); return; }
  }
  go('/');
}
let navKey = '';
function setMain(html) { $('#main').innerHTML = html; }

// ====== الهيكل ======
function navItems() {
  const u = S.user; const A = (h, icn, l, b) => ({ h, icn, l, b });
  const base = [A('/', 'store', 'الرئيسية'), A('/categories', 'grid', 'الفئات')];
  if (!u) return [...base, A('/login', 'user', 'دخول')];
  if (u.role === 'admin') return [...base, A('/admin', 'shield', 'الإدارة'), A('/account', 'user', 'حسابي')];
  if (u.role === 'vendor' || u.role === 'staff') return [...base, A('/vendor', 'grid', 'لوحتي'), A('/orders', 'file', 'طلباتي'), A('/account', 'user', 'حسابي')];
  return [...base, A('/wishlist', 'heart', 'المفضلة'), A('/orders', 'file', 'طلباتي'), A('/account', 'user', 'حسابي')];
}
function shell(path) {
  const items = navItems();
  $('#nav').innerHTML = items.map((i) => {
    const on = i.h === '/' ? (path === '/' || path.startsWith('/product') || path.startsWith('/store')) : path.startsWith(i.h);
    return `<a href="#${i.h}" class="${on ? 'on' : ''}">${ic(i.icn)}<span>${i.l}</span>${i.b ? `<i class="bdg">${arDigits(i.b)}</i>` : ''}</a>`;
  }).join('');
  const sub = S.user && S.user.role === 'admin' ? 'إدارة المنصة' : S.user && S.user.role === 'vendor' && path.startsWith('/vendor') ? 'لوحة التاجر' : 'سوقك الرقمي الموثوق';
  $('#hsub').textContent = sub;
  document.body.classList.toggle('nofab', /^\/(product|chat)/.test(path));
  const tb = $('#themeBtn'); if (tb) tb.innerHTML = ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
  $('#dotN').classList.toggle('hide', !(S.unread || S.unreadMsgs));
}
async function refreshMe() {
  if (!S.token) { S.user = null; return; }
  try {
    const r = await api('/me'); S.user = r.user; S.unread = r.unread; S.unreadMsgs = r.unread_msgs;
    S.wish = new Set(S.user.role !== 'admin' ? await api('/wishlist/ids') : []);
  } catch { S.user = null; }
}
function logout(silent) { localStorage.removeItem('tk'); S.token = null; S.user = null; S.wish = new Set(); if (!silent) toast('تم تسجيل الخروج'); go('/'); render(); }
async function setSession(r) { S.token = r.token; localStorage.setItem('tk', r.token); await refreshMe(); if (typeof syncPush === 'function') syncPush(); }

// ====== الأحداث العامة ======
const H = {};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = H[el.dataset.act];
  if (fn) { e.preventDefault(); guard(() => fn(el, e)); }
});
document.addEventListener('submit', (e) => { const f = e.target.closest('form[data-submit]'); if (f) { e.preventDefault(); guard(() => H[f.dataset.submit](f, e)); } });
const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const fv = (f) => Object.fromEntries(new FormData(f).entries());

// حقل رفع ملف عام
function uploader(id, label, url) {
  return `<div class="upl" data-act="upl" data-id="${id}" id="u_${id}">${url ? `<img src="${esc(url)}">` : `${ic('upload')} ${esc(label)}`}<input type="hidden" id="${id}" value="${esc(url || '')}"></div>`;
}
H.upl = async (el) => {
  const url = await pickImage(); if (!url) return;
  el.innerHTML = `<img src="${url}"><input type="hidden" id="${el.dataset.id}" value="${url}">`;
};


// ====== المظهر (فاتح/داكن) ======
function applyTheme(t) {
  document.documentElement.dataset.theme = t; try { localStorage.setItem('theme2', t); } catch {}
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0a1114' : '#ffffff';
  const tb = $('#themeBtn'); if (tb) tb.innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
}
H.theme = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); const t = $('#themeSw'); if (t) t.classList.toggle('on', document.documentElement.dataset.theme === 'dark'); };

// ====== إشعارات التطبيق (بشعار التطبيق) ======
const APP_ICON = '/icon-192.png';
let _lastNid = Number(localStorage.getItem('lastNid') || 0);
function showNotif(n) {
  const b = document.createElement('div'); b.className = 'nbanner';
  b.innerHTML = `<img src="${APP_ICON}" alt="صفقة"><div class="grow"><b>${esc(n.title)}</b><span>${esc(n.body)}</span></div>`;
  b.onclick = () => { b.remove(); go(n.url || '/notifications'); };
  document.body.appendChild(b); setTimeout(() => b.remove(), 6000);
  if ('Notification' in window && Notification.permission === 'granted') { try { new Notification(n.title, { body: n.body, icon: APP_ICON, badge: APP_ICON, dir: 'rtl', lang: 'ar' }); } catch {} }
}
async function pollNotifs(first) {
  if (!S.token || document.hidden && !first) return;
  try {
    const list = await api('/notifications');
    const maxId = list.reduce((m, n) => Math.max(m, n.id), 0);
    if (first && !_lastNid) _lastNid = maxId;
    const fresh = list.filter((n) => n.id > _lastNid && !n.read).reverse();
    if (!first) fresh.slice(-2).forEach(showNotif);
    if (maxId > _lastNid) { _lastNid = maxId; localStorage.setItem('lastNid', _lastNid); }
    S.unread = list.filter((n) => !n.read).length; $('#dotN') && $('#dotN').classList.toggle('hide', !(S.unread || S.unreadMsgs));
  } catch {}
}
// اشتراك Web Push: تصل الإشعارات للجهاز حتى والتطبيق مغلق
async function subscribePush() {
  if (!S.token || !('serviceWorker' in navigator) || !('PushManager' in window)) return false;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const { key } = await api('/push/key');
    const raw = atob(key.replace(/-/g, '+').replace(/_/g, '/')); const arr = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: arr });
  }
  await post('/push/subscribe', sub.toJSON());
  return true;
}
H.enablePush = async () => {
  if (!('Notification' in window)) return toast('المتصفح لا يدعم الإشعارات', true);
  const r = await Notification.requestPermission();
  if (r !== 'granted') return toast('لم يُسمح بالإشعارات', true);
  try { if (await subscribePush()) toast('تم تفعيل إشعارات الجهاز — ستصلك حتى والتطبيق مغلق'); else toast('تم التفعيل داخل التطبيق فقط (المتصفح لا يدعم الدفع الخلفي)'); }
  catch (e) { toast('تعذّر تفعيل إشعارات الخلفية: ' + e.message, true); }
};
// تجديد الاشتراك تلقائياً إذا كان الإذن ممنوحاً
const syncPush = () => { if ('Notification' in window && Notification.permission === 'granted' && S.token) subscribePush().catch(() => {}); };
setInterval(() => pollNotifs(false), 20000);
