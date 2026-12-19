/**
 * permissions.js - Trang Phân quyền (chỉ dành cho ADMIN)
 *  - Liệt kê tài khoản, tìm kiếm, lọc theo vai trò, phân trang
 *  - Đổi role của tài khoản giữa USER và ADMIN
 */
(function () {
  'use strict';

  const { Auth, api, fmt, escapeHtml, icon, toast } = window.App;

  const state = { page: 1, limit: 10, search: '', role: '' };
  let currentUser = Auth.getUser();

  const $ = (id) => document.getElementById(id);
  const tbody = $('user-tbody');
  const tableInfo = $('table-info');
  const pagination = $('pagination');
  const searchInput = $('search-input');
  const roleFilter = $('role-filter');

  function rowHtml(u) {
    const isSelf = currentUser && u.id === currentUser.id;
    const isAdminRole = u.role === 'ADMIN';
    const roleBadge = `<span class="badge ${isAdminRole ? 'badge-primary' : 'badge-muted'}">${u.role}</span>`;

    const controls = isSelf
      ? `<span class="badge badge-muted">${icon('lock')} Đang dùng</span>`
      : `<div class="role-toggle" role="group" aria-label="Phân quyền cho ${escapeHtml(u.username)}">
           <button type="button" data-action="set-role" data-id="${u.id}" data-role="USER"
                   class="${u.role === 'USER' ? 'active' : ''}">USER</button>
           <button type="button" data-action="set-role" data-id="${u.id}" data-role="ADMIN"
                   class="${u.role === 'ADMIN' ? 'active' : ''}">ADMIN</button>
         </div>`;

    return `
      <tr>
        <td class="col-id">#${u.id}</td>
        <td>
          <div class="user-cell">
            <div class="user-cell-avatar ${isAdminRole ? 'is-admin' : ''}">${escapeHtml(u.username.charAt(0))}</div>
            <div>
              <div class="user-cell-name">
                ${escapeHtml(u.username)}
                ${isSelf ? '<span class="badge badge-success">Bạn</span>' : ''}
              </div>
            </div>
          </div>
        </td>
        <td><span class="user-cell-email">${escapeHtml(u.email)}</span></td>
        <td>${roleBadge}</td>
        <td class="col-action">${controls}</td>
      </tr>`;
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

  async function loadUsers() {
    const qs = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => v !== '' && qs.set(k, v));

    try {
      const { items, summary, pagination: pg } = await api.get(`/users?${qs}`);

      $('stat-total').textContent = fmt.number(summary.total);
      $('stat-admins').textContent = fmt.number(summary.admins);
      $('stat-users').textContent = fmt.number(summary.users);

      tbody.innerHTML = items.length
        ? items.map(rowHtml).join('')
        : `<tr><td colspan="5"><div class="empty-state">${icon('users')} Không tìm thấy tài khoản phù hợp.</div></td></tr>`;

      const from = pg.total ? (pg.page - 1) * pg.limit + 1 : 0;
      const to = Math.min(pg.page * pg.limit, pg.total);
      tableInfo.textContent = `Hiển thị ${from}–${to} trên tổng ${fmt.number(pg.total)} tài khoản`;
      renderPagination(pg);
    } catch (err) {
      if (err.status === 403) {
        location.replace('/dashboard.html');
        return;
      }
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state">${escapeHtml(err.message)}</div></td></tr>`;
      toast(err.message, 'error');
    }
  }

  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="set-role"]');
    if (!btn || btn.classList.contains('active') || btn.disabled) return;

    const id = Number(btn.dataset.id);
    const role = btn.dataset.role;
    const group = btn.closest('.role-toggle');
    group.querySelectorAll('button').forEach((b) => (b.disabled = true));

    try {
      const res = await api.patch(`/users/${id}/role`, { role });
      toast(res.message, 'success');
      await loadUsers();
    } catch (err) {
      toast(err.message, 'error');
      group.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  });

  pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.page);
    loadUsers();
  });

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      state.page = 1;
      loadUsers();
    }, 300);
  });

  roleFilter.addEventListener('change', () => {
    state.role = roleFilter.value;
    state.page = 1;
    loadUsers();
  });

  (async function init() {
    currentUser = await window.App.userReady;
    if (!currentUser || currentUser.role !== 'ADMIN') {
      location.replace('/dashboard.html');
      return;
    }
    await loadUsers();
  })();
})();
