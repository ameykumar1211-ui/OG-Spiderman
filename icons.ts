const shapes = {
  trial:
    '<path d="m3 3 4 1 11 11-3 3L4 7zM13 19l6-6M17 17l4 4M14 7l3-3 4-1-1 4-3 3M10 16l-2 2-3-3 2-2M4 13l7 7M7 17l-4 4"/>',
  arms: '<path d="m9 11-4-6-3 4m13 2 4-6 3 4M9 14l-5 4 2 4m9-8 5 4-2 4M8 9l4-5 4 5-4 9z"/>',
  surge: '<path d="M4 20C12 18 1 9 9 4c-3 6 7 6 6 13m-4 4c10-5 4-11 5-17 1 6 9 8 3 16"/>',
  heal: '<path d="M12 2 3 6v5q1 7 9 11 8-4 9-11V6zM12 8v8m-4-4h8"/>',
  slam: '<path d="m6 3 6 3 6-3m-12 5 6 4 6-4m-6 4v6M2 12l5 5-4 4h18l-4-4 5-5"/>',
  pull: '<path d="M3 3l6 6H4m5 0V4m12-1-6 6h5m-5 0V4M3 21l6-6H4m5 0v5m12 1-6-6h5m-5 0v5"/>',
  burst:
    '<circle cx="12" cy="12" r="3"/><path d="m12 6 4-4 2 4 4 2-4 4 4 5-5 1-2 4-3-4-5 4-1-5-4-2 4-3-4-5 5-1 2-4z"/>',
  bounce:
    '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="7" r="2"/><path d="m7 18 10 1L5 5l12 2m-3 3 3-3-2-4"/>',
  snare: '<path d="M3 12 7 4h10l4 8-4 8H7ZM3 12h18M7 4l10 16M7 20 17 4M7 12l3-4h4l3 4-3 4h-4Z"/>',
  wing: '<path d="m2 5 10 6 10-6-3 8-4 1-3 5-3-5-4-1zM2 5l7 9m13-9-7 9"/>',
  dive: '<path d="M12 2v18m-7-9 7 9 7-9M7 4v3m10-3v3"/>',
  zip: '<path d="M3 12h16m-6-6 7 6-7 6M5 7h4m-4 10h4"/><circle cx="20" cy="12" r="2"/>',
  trick: '<path d="M5 9a8 8 0 1 1 1 9m-3-8 5 1 1-5M12 9v6M9 12h6"/>',
  dodge: '<path d="M2 9h7m-6 6h5m-2-3h8M13 5l8 7-8 7"/>',
  guard: '<path d="m12 2 9 4v5q-1 7-9 11-8-4-9-11V6zM7 9l5 5 5-5"/>',
  upper: '<path d="M12 21V4m-6 6 6-6 6 6M5 15v4m14-4v4"/>',
  strike:
    '<path d="M6 13V7a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v6l-5 6H9l-7-7q0-4 4-1Z"/>',
  wheel:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M4 7l5 3m6 4 5 3m0-10-5 3m-6 4-5 3m8-14v5m0 8v5"/>',

  hawk: '<path fill="currentColor" stroke="none" d="M1 5 9.7 8.1 12 11.1 14.4 8.1 23 5 20 10 14 12.5 12 16.5 10 12.5 4 10Z M3.7 11.4 9 13.8 10.9 17.8 6.5 14.9Z M20.3 11.4 15 13.8 13.1 17.8 17.5 14.9Z M10 5.6 13.7 4.5 12 9Z M10.2 17.2 12 19 13.8 17.2 12 22Z"/>',
  bolt: '<path fill="currentColor" d="M13 1 4 14h7l-1 9 10-14h-8Z"/>',
  pause: '<path stroke-width="3.3" d="M8 5v14M16 5v14"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z M9 3v15M15 6v15"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  pin: '<path d="m12 1 10 11-10 11L2 12Z"/><path fill="currentColor" stroke="none" d="m12 7 5 5-5 5-5-5Z"/>',
  mouse:
    '<rect x="5.4" y="1.7" width="13.2" height="20.6" rx="6.5"/><path d="M5.4 10h13.2M12 2v8"/><path fill="currentColor" d="M6 10c0-5 2-8 6-8v8Z"/>',
  jump: '<path d="m4 13 8-8 8 8m-16 6 8-8 8 8"/>',
  swing: '<path d="M19 4C6 10 8 21 1 18m18-14C2 7 7 14 2 13"/><circle cx="19" cy="4" r="2.8"/>',
  swap: '<path d="M3 8h18l-5-5M21 16H3l5 5"/>',
  power: '<path d="m4 12 6-2 2-7 2 7 7 2-7 2-2 7-2-7ZM5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  special: '<path d="m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5"/>',
  focus: '<circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6m10 0h6"/>',
  arrow: '<path d="M3 12h17M14 5l7 7-7 7"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3Zm13-1c3 2 3 6 0 8m3-11c4 4 4 10 0 14"/>',
}
export function icon(name: keyof typeof shapes) {
  return (
    '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    shapes[name] +
    '</svg>'
  )
}
