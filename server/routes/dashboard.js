/**
 * Dashboard API: summary (KPI), top-videos (bar chart), views-trend (line chart)
 */
const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth);

const STORAGE_QUOTA_GB = Number(process.env.STORAGE_QUOTA_GB) || 50;

// GET /api/dashboard/summary
router.get('/summary', async (req, res) => {
  const row = await db.get(
    `SELECT
       COUNT(*) AS "totalVideos",
       COALESCE(SUM(views), 0) AS "totalViews",
       ROUND(CAST(COALESCE(SUM(file_size_mb), 0) AS NUMERIC), 2) AS "totalStorageMB"
     FROM videos`
  );

  res.json({
    totalVideos: Number(row.totalVideos),
    totalViews: Number(row.totalViews),
    totalStorageMB: Number(row.totalStorageMB),
    storageQuotaGB: STORAGE_QUOTA_GB,
  });
});

// GET /api/dashboard/top-videos
router.get('/top-videos', async (req, res) => {
  const items = await db.all(
    'SELECT id, title, views FROM videos ORDER BY views DESC, id ASC LIMIT 10'
  );
  res.json({ items: items.map((r) => ({ id: r.id, title: r.title, views: Number(r.views) })) });
});

/** Danh sách nhãn liên tục để ngày/tháng không có dữ liệu vẫn hiển thị giá trị 0. */
function buildLabels(period) {
  const labels = [];
  const now = new Date();
  if (period === 'month') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      labels.push(d.toISOString().slice(0, 7));
    }
  } else {
    const days = period === 'week' ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      labels.push(d.toISOString().slice(0, 10));
    }
  }
  return labels;
}

// GET /api/dashboard/views-trend?period=day|week|month
router.get('/views-trend', async (req, res) => {
  const raw = String(req.query.period || 'day');
  const period = ['day', 'week', 'month'].includes(raw) ? raw : 'day';
  const labels = buildLabels(period);

  // substr(view_date, 1, 7) tương thích cả SQLite và PostgreSQL
  const rows =
    period === 'month'
      ? await db.all(
          `SELECT substr(view_date, 1, 7) AS label, SUM(views_count) AS total
           FROM video_view_logs
           WHERE view_date >= ?
           GROUP BY substr(view_date, 1, 7)`,
          [`${labels[0]}-01`]
        )
      : await db.all(
          `SELECT view_date AS label, SUM(views_count) AS total
           FROM video_view_logs
           WHERE view_date >= ?
           GROUP BY view_date`,
          [labels[0]]
        );

  const map = new Map(rows.map((r) => [r.label, Number(r.total)]));
  res.json({
    period,
    labels,
    values: labels.map((l) => map.get(l) || 0),
  });
});

module.exports = router;
