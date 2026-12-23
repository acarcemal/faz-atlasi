'use strict';
/* Arayüz ikonları: 20 × 20, tek çizgi kalınlığı, renk yazıdan gelir. ikon('ad') SVG metni döndürür. */
const IKONLAR = {
  sigdir: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>',
  arti: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4M6.5 9h5M9 6.5v5"/>',
  eksi: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4M6.5 9h5"/>',
  ara: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>',
  pin: '<path d="M10 18v-6M5.500 12h9L13 8V3H7v5z"/>',
  pinSil: '<path d="M10 18v-6M5.500 12h9L13 8V3H7v5zM3 3l14 14"/>',
  faz: '<path d="M3 3h14v14H3zM3 11c6 0 8-3 14-3M9 9.800V17"/>',
  bant: '<path d="M2 5c5 6 6 6 8 6s3 0 8-6M2 9c5 6 6 6 8 6s3 0 8-6"/>',
  emp: '<path d="M2 5c5 8 7 8 8 8s3 0 8-8" stroke-dasharray="0.1 3" stroke-width="2.2"/>',
  etiket: '<path d="M4 16L10 4l6 12M6.500 11.500h7"/>',
  izgara: '<path d="M3 3h14v14H3zM3 7.700h14M3 12.300h14M7.700 3v14M12.300 3v14"/>',
  kaydet: '<path d="M10 3v9M6 8.500l4 4 4-4M3 14v3h14v-3"/>',
  yardim: '<circle cx="10" cy="10" r="7.500"/><path d="M7.800 8a2.200 2.200 0 1 1 3.200 2c-.7.4-1 .8-1 1.600M10 14v.1"/>',
  islem: '<path d="M8 11V4a2 2 0 0 1 4 0v7a4 4 0 1 1-4 0zM10 8v6"/>',
  sogu: '<path d="M3 3v14h14M5 5c4 0 3 9 11 9"/>',
  nokta: '<circle cx="10" cy="10" r="3"/><path d="M10 1v5M10 14v5M1 10h5M14 10h5"/>',
  celik: '<path d="M3 7l7-4 7 4v6l-7 4-7-4zM3 7l7 4 7-4M10 11v6"/>',
  uyari: '<path d="M10 3l8 14H2zM10 8v4.500M10 14.700v.1"/>',
  bilgi: '<circle cx="10" cy="10" r="7.500"/><path d="M10 9v5M10 6.200v.1"/>',
};
const ikon = (ad) => `<svg class="ikon" viewBox="0 0 20 20" aria-hidden="true">${IKONLAR[ad]}</svg>`;
