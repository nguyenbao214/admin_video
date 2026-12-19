/**
 * videos.js - Trang List Video: bảng, tìm kiếm, lọc, sắp xếp, phân trang, Thêm/Sửa/Xóa
 */
(function () {
  'use strict';

  const { Auth, api, fmt, escapeHtml, icon, toast, showAlert, hideAlert, setLoading } = window.App;
  const DEFAULT_THUMB = '/images/default-thumb.svg';

  const state = { page: 1, limit: 10, search: '', category_id: '', sort: 'id', order: 'asc' };
  let isAdmin = Auth.isAdmin();
  let categories = [];
  let videosById = new Map();
  let deletingId = null;

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const tbody = $('video-tbody');
  const tableInfo = $('table-info');
  const pagination = $('pagination');
  const searchInput = $('search-input');
  const categoryFilter = $('category-filter');

  const videoModal = $('video-modal');
  const videoForm = $('video-form');
  const formAlert = $('video-form-alert');
  const fields = {
    id: $('video-id'),
    title: $('video-title'),
    thumbnail: $('video-thumbnail'),
    category_id: $('video-category'),
    status: $('video-status'),
    views: $('video-views'),
    file_size_mb: $('video-size'),
    duration_seconds: $('video-duration'),
    video_url: $('video-url'),
    description: $('video-description'),
  };
  const thumbPreview = $('thumb-preview');

  const deleteModal = $('delete-modal');

  // Ảnh lỗi -> dùng ảnh mặc định (bắt sự kiện error ở capture phase)
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (img.tagName === 'IMG' && !img.src.endsWith(DEFAULT_THUMB)) img.src = DEFAULT_THUMB;
    },
    true
  );

  // ---------- Categories ----------
  async function loadCategories() {
    const res = await api.get('/categories');
    categories = res.items;
    const options = categories
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join('');
    categoryFilter.insertAdjacentHTML('beforeend', options);
    fields.category_id.insertAdjacentHTML('beforeend', options);
  }

  // ---------- Table ----------
  const STATUS_BADGE = {
    PUBLISHED: 'badge-success',
    DRAFT: 'badge-warning',
    PRIVATE: 'badge-muted',
  };

  function rowHtml(v) {
    const actions = isAdmin
      ? `<button class="btn btn-sm btn-edit" data-action="edit" data-id="${v.id}">${icon('edit')} Edit</button>
         <button class="btn btn-sm btn-delete" data-action="delete" data-id="${v.id}">${icon('trash')} Delete</button>`
      : `<span class="badge badge-muted">${icon('lock', 'icon')} Chỉ xem</span>`;

    return `
      <tr>
        <td class="col-id">#${v.id}</td>
        <td class="col-thumb">
          <img class="thumb" src="${escapeHtml(v.thumbnail || DEFAULT_THUMB)}" alt="" loading="lazy" />
        </td>
        <td>
          <div class="video-title">${escapeHtml(v.title)}</div>
          <div class="video-meta">
            ${v.category_name ? `<span class="badge badge-primary">${escapeHtml(v.category_name)}</span>` : ''}
            <span class="badge ${STATUS_BADGE[v.status] || 'badge-muted'}">${v.status}</span>
            <span>${fmt.storage(v.file_size_mb)}</span>
            <span>·</span>
            <span>${fmt.duration(v.duration_seconds)}</span>
          </div>
        </td>
        <td class="col-views">${fmt.number(v.views)}</td>
        <td class="col-action">${actions}</td>
      </tr>`;
  }

  function renderSortIndicators() {
    document.querySelectorAll('th.sortable').forEach((th) => {
      th.querySelector('.sort-indicator')?.remove();
      if (th.dataset.sort === state.sort) {
        th.insertAdjacentHTML('beforeend', `<span class="sort-indicator">${state.order === 'asc' ? '▲' : '▼'}</span>`);
        th.setAttribute('aria-sort', state.order === 'asc' ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
    });
  }

  function renderPagination({ page, totalPages }) {
    if (totalPages <= 1) {
      pagination.innerHTML = '';
      return;
    }
    const pages = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    pagination.innerHTML = [
      `<button data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Trang trước">‹</button>`,
      ...pages.map((p) =>
        p === '…'
          ? '<button disabled>…</button>'
          : `<button data-page="${p}" class="${p === page ? 'active' : ''}">${p}</button>`
      ),
      `<button data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''} aria-label="Trang sau">›</button>`,
    ].join('');
  }

  async function loadVideos() {
    const qs = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => v !== '' && qs.set(k, v));

    try {
      const { items, pagination: pg } = await api.get(`/videos?${qs}`);

      // Trang hiện tại trống sau khi xóa -> lùi về trang trước
      if (!items.length && pg.total > 0 && state.page > 1) {
        state.page = pg.totalPages;
        return loadVideos();
      }

      videosById = new Map(items.map((v) => [v.id, v]));
      tbody.innerHTML = items.length
        ? items.map(rowHtml).join('')
        : `<tr><td colspan="5"><div class="empty-state">${icon('video')}
             ${state.search || state.category_id ? 'Không tìm thấy video phù hợp.' : 'Chưa có video nào.'}
           </div></td></tr>`;

      const from = pg.total ? (pg.page - 1) * pg.limit + 1 : 0;
      const to = Math.min(pg.page * pg.limit, pg.total);
      tableInfo.textContent = `Hiển thị ${from}–${to} trên tổng ${fmt.number(pg.total)} video`;
      renderPagination(pg);
      renderSortIndicators();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state">${escapeHtml(err.message)}</div></td></tr>`;
      toast(err.message, 'error');
    }
  }

  // ---------- Modal helpers ----------
  let lastFocused = null;
  function openModal(modal) {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('input:not([type="hidden"]), button.btn-danger')?.focus();
  }
  function closeModal(modal) {
    modal.hidden = true;
    document.body.style.overflow = '';
    lastFocused?.focus?.();
  }

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('[data-close-modal]')) closeModal(modal);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal:not([hidden])').forEach(closeModal);
  });

  // ---------- Add / Edit ----------
  function fillForm(video) {
    fields.id.value = video?.id ?? '';
    fields.title.value = video?.title ?? '';
    fields.thumbnail.value = video?.thumbnail ?? '';
    fields.category_id.value = video?.category_id ?? '';
    fields.status.value = video?.status ?? 'PUBLISHED';
    fields.views.value = video?.views ?? 0;
    fields.file_size_mb.value = video?.file_size_mb ?? 0;
    fields.duration_seconds.value = video?.duration_seconds ?? 0;
    fields.video_url.value = video?.video_url ?? '';
    fields.description.value = video?.description ?? '';
    thumbPreview.src = fields.thumbnail.value || DEFAULT_THUMB;
    fields.title.classList.remove('is-invalid');
    hideAlert(formAlert);
  }

  function openAddModal() {
    fillForm(null);
    $('video-modal-title').textContent = 'Thêm video mới';
    $('video-submit').textContent = 'Thêm video';
    openModal(videoModal);
  }

  async function openEditModal(id) {
    try {
      const video = await api.get(`/videos/${id}`);
      fillForm(video);
      $('video-modal-title').textContent = `Sửa video #${video.id}`;
      $('video-submit').textContent = 'Lưu thay đổi';
      openModal(videoModal);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  fields.thumbnail.addEventListener('input', () => {
    thumbPreview.src = fields.thumbnail.value.trim() || DEFAULT_THUMB;
  });

  videoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert(formAlert);

    const payload = {
      title: fields.title.value.trim(),
      thumbnail: fields.thumbnail.value.trim(),
      category_id: fields.category_id.value ? Number(fields.category_id.value) : null,
      status: fields.status.value,
      views: Number(fields.views.value),
      file_size_mb: Number(fields.file_size_mb.value),
      duration_seconds: Number(fields.duration_seconds.value),
      video_url: fields.video_url.value.trim(),
      description: fields.description.value.trim(),
    };

    if (!payload.title) {
      fields.title.classList.add('is-invalid');
      fields.title.focus();
      return showAlert(formAlert, 'Tiêu đề không được để trống.');
    }
    if (!Number.isInteger(payload.views) || payload.views < 0) {
      return showAlert(formAlert, 'Lượt xem phải là số nguyên ≥ 0.');
    }
    if (!Number.isFinite(payload.file_size_mb) || payload.file_size_mb < 0) {
      return showAlert(formAlert, 'Dung lượng phải là số ≥ 0.');
    }
    if (!Number.isInteger(payload.duration_seconds) || payload.duration_seconds < 0) {
      return showAlert(formAlert, 'Thời lượng phải là số nguyên ≥ 0.');
    }

    const id = fields.id.value;
    const submit = $('video-submit');
    setLoading(submit, true, 'Đang lưu...');
    try {
      if (id) {
        await api.put(`/videos/${id}`, payload);
        toast('Đã cập nhật video', 'success');
      } else {
        await api.post('/videos', payload);
        toast('Đã thêm video mới', 'success');
        state.page = 1;
        state.sort = 'id';
        state.order = 'desc'; // hiện video mới nhất lên đầu
      }
      closeModal(videoModal);
      await loadVideos();
    } catch (err) {
      showAlert(formAlert, err.message);
    } finally {
      setLoading(submit, false);
    }
  });

  // ---------- Delete ----------
  function openDeleteModal(id) {
    const video = videosById.get(id);
    if (!video) return;
    deletingId = id;
    $('delete-video-title').textContent = `#${video.id} "${video.title}"`;
    openModal(deleteModal);
  }

  $('confirm-delete-btn').addEventListener('click', async () => {
    if (!deletingId) return;
    const btn = $('confirm-delete-btn');
    setLoading(btn, true, 'Đang xóa...');
    try {
      await api.del(`/videos/${deletingId}`);
      toast('Đã xóa video', 'success');
      closeModal(deleteModal);
      deletingId = null;
      await loadVideos();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(btn, false);
    }
  });

  // ---------- Events ----------
  tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || !isAdmin) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') openEditModal(id);
    if (btn.dataset.action === 'delete') openDeleteModal(id);
  });

  pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.page);
    loadVideos();
  });

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      state.page = 1;
      loadVideos();
    }, 300);
  });

  categoryFilter.addEventListener('change', () => {
    state.category_id = categoryFilter.value;
    state.page = 1;
    loadVideos();
  });

  document.querySelectorAll('th.sortable').forEach((th) =>
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.sort === key) state.order = state.order === 'asc' ? 'desc' : 'asc';
      else {
        state.sort = key;
        state.order = key === 'views' ? 'desc' : 'asc';
      }
      state.page = 1;
      loadVideos();
    })
  );

  $('add-video-btn').addEventListener('click', () => isAdmin && openAddModal());

  // ---------- Init ----------
  (async function init() {
    const [user] = await Promise.all([
      window.App.userReady,
      loadCategories().catch((err) => toast(err.message, 'error')),
    ]);
    isAdmin = user?.role === 'ADMIN';
    await loadVideos();
  })();
})();
