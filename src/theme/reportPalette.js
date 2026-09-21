// Shared, muted palette aligned with Map marker tones.
// Keep this small so tweaking colors is easy.

export const reportPalette = {
  // Map marker tones (muted, not neon)
  leaf: 'rgba(227, 93, 106, 0.85)',
  sensor: 'rgba(74, 144, 226, 0.85)',

  // Healthiness thresholds (muted, aligned with UI)
  health: {
    good: 'rgba(142, 205, 64, 0.95)', // muted “lemon green” (less neon)
    ok: 'rgba(227, 184, 93, 0.9)',  // muted amber (less “banana yellow”)
    bad: 'rgba(227, 93, 106, 0.9)', // reuse leaf tone for “bad”
    remainder: 'rgba(128, 128, 128, 0.75)',
  },

  // Index dots/lines
  vari: 'rgba(74, 144, 226, 0.85)', // use sensor tone instead of bright #007bff
};

