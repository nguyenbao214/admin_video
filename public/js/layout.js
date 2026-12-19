/**
 * layout.js - Sidebar + Topbar dùng chung cho Dashboard & List Video
 *  - Hiển thị thông tin user đang đăng nhập
 *  - Ẩn/hiện phần tử theo quyền: [data-admin-only], [data-user-only]
 *  - Đăng xuất, menu mobile, đánh dấu menu đang active
 */
(function () {
  'use strict';

  const { Auth, api } = window.App;

  function applyUser(user) {
    if (!user) return;
    document.querySelectorAll('[data-user-name]').forEach((el) => (el.textContent = user.username));
    document.querySelectorAll('[data-user-email]').forEach((el) => (el.textContent = user.email));
    document.querySelectorAll('[data-user-initial]').forEach((el) => (el.textContent = user.username.charAt(0)));
    document.querySelectorAll('[data-user-role]').forEach((el) => {
      el.textContent = user.role;
      el.className = `badge ${user.role === 'ADMIN' ? 'badge-primary' : 'badge-muted'}`;
    });
    const isAdmin = user.role === 'ADMIN';
    document.querySelectorAll('[data-admin-only]').forEach((el) => (el.hidden = !isAdmin));
    document.querySelectorAll('[data-user-only]').forEach((el) => (el.hidden = isAdmin));
  }

  // Hiển thị ngay từ dữ liệu đã lưu, sau đó đồng bộ lại với server
  applyUser(Auth.getUser());

  window.App.userReady = api
    .get('/auth/me')
    .then(({ user }) => {
      Auth.updateUser(user);
      applyUser(user);
      if (document.body.dataset.adminPage === 'true' && user.role !== 'ADMIN') {
        location.replace('/dashboard.html');
      }
      return user;
    })
    .catch(() => Auth.getUser());

  // Active menu
  const current = location.pathname.replace(/\/$/, '/dashboard.html');
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === current);
  });

  // Logout
  document.querySelectorAll('[data-action="logout"]').forEach((btn) =>
    btn.addEventListener('click', () => Auth.logout())
  );

  // Mobile sidebar
  const app = document.querySelector('.app');
  document.querySelector('.menu-toggle')?.addEventListener('click', () => app.classList.toggle('sidebar-open'));
  document.querySelector('.sidebar-backdrop')?.addEventListener('click', () => app.classList.remove('sidebar-open'));
})();
