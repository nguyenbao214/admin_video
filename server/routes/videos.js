/**
 * Videos API: list (search / filter / pagination), detail, create, update, delete
 */
const { createRouter } = require('../router');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = createRouter();
router.use(requireAuth);

const DEFAULT_THUMB = '/images/default-thumb.svg';
const STATUSES = ['PUBLISHED', 'DRAFT', 'PRIVATE'];
const SORTS = { id: 'v.id', title: 'v.title', views: 'v.views', created_at: 'v.created_at', file_size_mb: 'v.file_size_mb' };

const SELECT_VIDEO = `
  SELECT v.*, c.name AS category_name, u.username AS uploaded_by_username
  FROM videos v
  LEFT JOIN video_categories c ON c.id = v.category_id
  LEFT JOIN users u ON u.id = v.uploaded_by`;

const findVideo = (db, id) => db.get(`${SELECT_VIDEO} WHERE v.id = ?`, [id]);

/** Chuẩn hóa & kiểm tra dữ liệu video. `base` là bản ghi hiện tại khi cập nhật. */
async function validateVideo(db, body = {}, base = {}) {
  const pick = (key) => (body[key] !== undefined ? body[key] : base[key]);
  const errors = [];

  const title = String(pick('title') ?? '').trim();
  if (!title) errors.push('Tiêu đề không được để trống');
  if (title.length > 200) errors.push('Tiêu đề tối đa 200 ký tự');

  const thumbnail = String(pick('thumbnail') ?? '').trim() || DEFAULT_THUMB;
  const description = String(pick('description') ?? '').trim();
  const video_url = String(pick('video_url') ?? '').trim();

  const views = Number(pick('views') ?? 0);
  if (!Number.isInteger(views) || views < 0) errors.push('Lượt xem phải là số nguyên ≥ 0');

  const file_size_mb = Number(pick('file_size_mb') ?? 0);
  if (!Number.isFinite(file_size_mb) || file_size_mb < 0) errors.push('Dung lượng (MB) phải là số ≥ 0');

  const duration_seconds = Number(pick('duration_seconds') ?? 0);
  if (!Number.isInteger(duration_seconds) || duration_seconds < 0) errors.push('Thời lượng phải là số nguyên ≥ 0');

  const status = String(pick('status') ?? 'PUBLISHED').toUpperCase();
  if (!STATUSES.includes(status)) errors.push('Trạng thái không hợp lệ');

  let category_id = pick('category_id');
  category_id = category_id === '' || category_id === null || category_id === undefined ? null : Number(category_id);
  if (category_id !== null) {
    const exists =
      Number.isInteger(category_id) &&
      (await db.get('SELECT 1 FROM video_categories WHERE id = ?', [category_id]));
    if (!exists) errors.push('Danh mục không tồn tại');
  }

  return {
    errors,
    data: { title, description, thumbnail, video_url, file_size_mb: Math.round(file_size_mb * 100) / 100, duration_seconds, views, category_id, status },
  };
}

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/videos?search=&category_id=&page=1&limit=10&sort=id&order=asc
router.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const categoryId = parseId(req.query.category_id);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const sort = SORTS[req.query.sort] || SORTS.id;
  const order = String(req.query.order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const where = [];
  const params = [];
  if (search) {
    where.push('LOWER(v.title) LIKE LOWER(?)');
    params.push(`%${search}%`);
  }
  if (categoryId) {
    where.push('v.category_id = ?');
    params.push(categoryId);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await req.db.get(`SELECT COUNT(*) AS total FROM videos v ${whereSql}`, params);
  const total = Number(countRow.total);
  const items = await req.db.all(
    `${SELECT_VIDEO} ${whereSql} ORDER BY ${sort} ${order}, v.id ASC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );

  res.json({
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/videos/:id
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const video = id ? await findVideo(req.db, id) : null;
  if (!video) return res.status(404).json({ error: 'Không tìm thấy video' });
  res.json(video);
});

// POST /api/videos  (ADMIN)
router.post('/', requireAdmin, async (req, res) => {
  const { errors, data } = await validateVideo(req.db, req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('. '), errors });

  const result = await req.db.run(
    `INSERT INTO videos (title, description, thumbnail, video_url, file_size_mb, duration_seconds, views, category_id, uploaded_by, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.description,
      data.thumbnail,
      data.video_url,
      data.file_size_mb,
      data.duration_seconds,
      data.views,
      data.category_id,
      req.user.id,
      data.status,
    ]
  );

  res.status(201).json(await findVideo(req.db, result.lastInsertRowid));
});

// PUT /api/videos/:id  (ADMIN)
router.put('/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  const current = id ? await req.db.get('SELECT * FROM videos WHERE id = ?', [id]) : null;
  if (!current) return res.status(404).json({ error: 'Không tìm thấy video' });

  const { errors, data } = await validateVideo(req.db, req.body, current);
  if (errors.length) return res.status(400).json({ error: errors.join('. '), errors });

  await req.db.run(
    `UPDATE videos SET title = ?, description = ?, thumbnail = ?, video_url = ?, file_size_mb = ?,
       duration_seconds = ?, views = ?, category_id = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      data.title,
      data.description,
      data.thumbnail,
      data.video_url,
      data.file_size_mb,
      data.duration_seconds,
      data.views,
      data.category_id,
      data.status,
      id,
    ]
  );

  res.json(await findVideo(req.db, id));
});

// DELETE /api/videos/:id  (ADMIN)
router.delete('/:id', requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  const result = id ? await req.db.run('DELETE FROM videos WHERE id = ?', [id]) : { changes: 0 };
  if (!result.changes) return res.status(404).json({ error: 'Không tìm thấy video' });
  res.json({ message: 'Đã xóa video thành công', deletedId: id });
});

module.exports = router;
