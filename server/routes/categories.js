/**
 * Categories API
 */
const { createRouter } = require('../router');
const { requireAuth } = require('../middleware/authMiddleware');

const router = createRouter();
router.use(requireAuth);

// GET /api/categories
router.get('/', async (req, res) => {
  const items = await req.db.all(
    `SELECT c.id, c.name, c.slug, c.description, COUNT(v.id) AS video_count
     FROM video_categories c
     LEFT JOIN videos v ON v.category_id = c.id
     GROUP BY c.id, c.name, c.slug, c.description
     ORDER BY c.id`
  );
  res.json({
    items: items.map((c) => ({ ...c, video_count: Number(c.video_count) })),
  });
});

module.exports = router;
