// One common 24-unit stroke for controls on the cover and in the cab.
const iconPaths={
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  joint:'<path d="m2 14 5-1 5-6 5 6 5 1M3 18h18"/>',
  call:'<path d="M9 16a5 5 0 0 1 0-8m6 0a5 5 0 0 1 0 8M6 19a9 9 0 0 1 0-14m12 0a9 9 0 0 1 0 14M12 13v8"/><circle cx="12" cy="12" r="1.5"/>',
  convoy:'<path d="M3 11h18l-2-5H5l-2 5v6h18v-6M5 17v2m14-2v2M6 14h1m10 0h1M10 3h4"/>',
  home:'<path d="M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9" stroke-linejoin="round"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  sunset:'<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3 8l2 2m16-2-2 2"/>',
  fog:'<path d="M4 12a3.7 3.7 0 0 1 2.1-6.7A5.4 5.4 0 0 1 16.4 7a3.4 3.4 0 0 1 3.5 5H7M3 16h11m4 0h3M5 20h14"/>',
  rain:'<path d="M4.8 14A4 4 0 0 1 6 6.2a5.3 5.3 0 0 1 10.2 1.2A3.5 3.5 0 0 1 19.6 14H5M8 17l-1 2m6-2-2 4m7-4-1 2"/>',
  clock:'<circle cx="12" cy="12.8" r="8.2"/><path d="M9.5 2h5M12 9v4l3 2M19.4 7.15l1.8-1.8"/>',
  star:'<path d="M12 2.5l3.2 6.3 6.8 1-5 4.7 1.3 7-6.3-3.2-6.3 3.2 1.3-7-5-4.7 6.8-1z" fill="currentColor" stroke-width="1.65"/>',
  streak:'<path d="M4 12l5 5 11-11M4 19h3M5 6h4"/>',
  wind:'<path d="M3 8h9c3.7 0 3.7-5 1-5-1.5 0-2.4.6-2.8 1.6M2 12h17.5c3.6 0 3.4-4.4.7-4.4M5 16h10c2.9 0 3 5 .2 5-1.5 0-2.2-.6-2.4-1.6"/>',
  route:'<path d="M12 22s7-7.6 7-13a7 7 0 1 0-14 0c0 5.4 7 13 7 13Z"/><circle cx="12" cy="9" r="2.6"/>',
  tree:'<path d="M12 2 6 11h3l-5 7h16l-5-7h3Zm0 16v4"/>',
  gate:'<path d="M3 8h18v4H3zM6 12v8m12-8v8M9 15v4m6-4v4M11 4h2M4 20h16"/>',
  peak:'<path d="M2 19 11 4l4 7 2-3 5 11ZM8 9l3 2 2-2"/>',
  film:'<rect x="2.1" y="4" width="19.8" height="16" rx="2.4"/><path d="M2 8h20M2 16h20M7 4v4m5-4v4m5-4v4M7 16v4m5-4v4m5-4v4"/>',
  photo:'<path d="M3 7h4l1.7-3h6.6L17 7h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/><path d="M18.5 10h.2"/>',
  focus:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3.5"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-28 12 12)"/><path d="M8 6a7.2 7.2 0 0 1 11 8m-3 4a7.2 7.2 0 0 1-11-8"/>',
  move:'<path d="M5 12h14M12 5v14M6 9l-3 3 3 3m12-6 3 3-3 3M9 6l3-3 3 3M9 18l3 3 3-3"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3.4"/>',
  reset:'<path d="M4 4v6h6M4 10a8.2 8.2 0 1 1 1.7 7"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  sliders:'<path d="M3 7h9m6 0h3M3 17h3m6 0h9"/><circle cx="15" cy="7" r="3"/><circle cx="9" cy="17" r="3"/>',
  camera:'<rect x="2" y="7" width="14" height="11" rx="3"/><path d="M16 11l6-3v9l-6-3"/>',
  gull:'<path d="M11.8 15.4Q8 10.1 2 8.5q5-1 9.8 3.5Q16 6 22 6.1q-5.7 3-10.2 9.3ZM3.7 19q4.6-2.3 8.3.3 3.9-3 8.3-2.3"/>',
  horn:'<path d="M9 9l9-5v16l-9-5H5a3 3 0 0 1 0-6zM8 9v6m-3 0v5h4v-5m12-5v4"/>',
  signal:'<path d="M3 18h18m-17 0l2-9h2l1-4h3l1 4h3m-10 3h8m6-9q4 6 .2 11M17 5q2.6 3 .2 6M2 21q2-1 4 0t4 0 4 0 4 0 4 0"/>',
  beacon:'<path d="M4 21v-3h16v3zm2-3V13a6 6 0 0 1 12 0v5M12 2v2M4 5l1.5 1.5m13 0L20 5M2 12h1m18 0h1M10 13a2 2 0 0 1 2-2"/>',
  hand:'<g stroke-width="1.7"><path d="M7.8 14.5L4 8a1.5 1.5 0 0 1 2.6-1.5l3.2 5.3-3.2-6.9a1.4 1.4 0 0 1 2.6-1.1l3.1 6.4-2.1-6.4a1.44 1.44 0 0 1 2.7-.93l2.6 6.7-1.2-4a1.34 1.34 0 0 1 2.5-.89l2.5 7.2a7.06 7.06 0 0 1-11.2 7.7l-5.2-5a1.6 1.6 0 0 1 2.1-2.3zM14 12q-3-.2-4.5 2.4M5 21l-3-3M19 2q1.7 1.4 2.6 4"/></g>',
  alert:'<path d="M10.4 4a1.9 1.9 0 0 1 3.2 0l8.22 14.24a1.8 1.8 0 0 1-1.57 2.72H3.75a1.8 1.8 0 0 1-1.57-2.72Z"/><path d="M12 9v4.5m0 3.5v.1"/>',
  trophy:'<path d="M6 3h12l-.8 7.8a5.24 5.24 0 0 1-10.4 0L6 3Zm0 2H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-4 0h8"/>',
  sound:'<path d="M4 9h3l5-4v14l-5-4H4zM16 9c2 1.7 2 4.3 0 6M19 5.8a8.6 8.6 0 0 1 0 12.4"/>',
  muted:'<path d="M4 9h3l5-4v14l-5-4H4zM16.5 9.5l5 5m0-5-5 5"/>',
  music:'<path d="M9 18V6l11-3v12M9 10l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  help:'<circle cx="12" cy="12" r="9.2"/><path d="M9 9a3 3 0 1 1 5.25 2c-1.1 1-2.25 1.2-2.25 2.7M12 17h.01"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  next:'<path d="M9 5l7 7-7 7"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  wheel:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="1.9"/><path d="M3 10q9-4 18 0M3 11c5 .2 7.3 4.9 7.6 10M21 11c-5 .2-7.3 4.9-7.6 10"/>',
  zen:'<path d="M3 14c1.5 0 2-1.45 4.5-1.45s2.8 1.45 4.6 1.45c2.2 0 2.4-1.45 4.6-1.45s3.1 1.45 4.3 1.45M3 18.5c1.5 0 2-1.45 4.5-1.45s2.8 1.45 4.6 1.45c2.2 0 2.4-1.45 4.6-1.45s3.1 1.45 4.3 1.45M6 10a6 6 0 0 1 12 0"/>',
  pause:'<path d="M9 5v14M15 5v14" stroke-width="4.5"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  bridge:'<path d="M2 19h20M7 21V4m10 17V4M2 15q3-2 5-10c2 8 8 8 10 0q2 8 5 10M4.3 13v6m5-9v9M12 11v8m2.7-9v9m5-6v6"/>'
};
export function icon(name){
  return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[name]||'')+'</svg>';
}
export const skyOptions={sunny:['sun','Sunny day'],golden:['sunset','Golden hour'],fog:['fog','Karl the Fog'],rain:['rain','Heavy rain']};
export function drawIcons(root=document) {
  for(const e of root.querySelectorAll('[data-icon]'))e.innerHTML=icon(e.dataset.icon);
}
