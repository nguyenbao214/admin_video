/**
 * Sinh ảnh thumbnail SVG (16:9) cho 12 video mẫu + ảnh fallback.
 * Ảnh lưu local nên chạy offline vẫn hiển thị đẹp.
 * Chạy: node scripts/generate-thumbs.js
 */
const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.join(__dirname, '..', 'public', 'images', 'thumbs');
fs.mkdirSync(OUT_DIR, { recursive: true });

const THEMES = [
  { bg: '#DBEAFE', accent: '#2563EB' },
  { bg: '#DCFCE7', accent: '#16A34A' },
  { bg: '#FEF3C7', accent: '#D97706' },
  { bg: '#EDE9FE', accent: '#7C3AED' },
  { bg: '#FCE7F3', accent: '#DB2777' },
  { bg: '#CFFAFE', accent: '#0891B2' },
];

const VIDEOS = [
  ['Vibe Coding', '30 phút'],
  ['HTML & CSS', 'Admin Dashboard'],
  ['JavaScript', 'Fetch & Async'],
  ['SQLite', 'Database Design'],
  ['Chart.js', 'Biểu đồ nền trắng'],
  ['Auth JWT', 'Login / Register'],
  ['SQL Tuning', 'Dashboard Stats'],
  ['Prompting', '10 mẹo code sạch'],
  ['CSS Grid', 'Responsive Admin'],
  ['CRUD', 'Không reload trang'],
  ['Deploy', 'Node.js + SQLite'],
  ['Storage', 'Backup & Quản lý'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function thumbSvg(index, title, subtitle) {
  const { bg, accent } = THEMES[index % THEMES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg}"/>
      <stop offset="1" stop-color="#FFFFFF"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" fill="url(#g)"/>
  <circle cx="270" cy="34" r="60" fill="${accent}" opacity="0.08"/>
  <circle cx="40" cy="170" r="50" fill="${accent}" opacity="0.06"/>
  <text x="20" y="34" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="${accent}">#${index + 1}</text>
  <text x="20" y="98" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="800" fill="#0F172A">${esc(title)}</text>
  <text x="20" y="124" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="500" fill="#475569">${esc(subtitle)}</text>
  <g transform="translate(262 128)">
    <circle r="20" fill="${accent}"/>
    <path d="M-6 -9 L10 0 L-6 9 Z" fill="#FFFFFF"/>
  </g>
</svg>
`;
}

VIDEOS.forEach(([title, subtitle], i) => {
  fs.writeFileSync(path.join(OUT_DIR, `video-${i + 1}.svg`), thumbSvg(i, title, subtitle));
});

const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <rect width="320" height="180" fill="#F1F5F9"/>
  <rect x="120" y="58" width="80" height="56" rx="10" fill="none" stroke="#94A3B8" stroke-width="4"/>
  <path d="M152 74 L172 86 L152 98 Z" fill="#94A3B8"/>
  <text x="160" y="140" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#94A3B8">No thumbnail</text>
</svg>
`;
fs.writeFileSync(path.join(__dirname, '..', 'public', 'images', 'default-thumb.svg'), fallback);

console.log(`Đã tạo ${VIDEOS.length} thumbnail + default-thumb.svg`);
