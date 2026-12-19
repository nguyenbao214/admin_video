/**
 * api.js - Helper dùng chung cho mọi trang:
 *  - Quản lý phiên đăng nhập (token + user) trong localStorage / sessionStorage
 *  - Gọi REST API bằng fetch, tự gắn JWT, tự chuyển về login khi 401
 *  - Định dạng số, dung lượng, escape HTML, toast, icon SVG
 */
(function () {
  'use strict';

  const TOKEN_KEY = 'av_token';
  const USER_KEY = 'av_user';

  // ---------------------------------------------------------------- Session
  const Auth = {
    getToken() {
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    },
    getUser() {
      try {
        return JSON.parse(localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY));
      } catch {
        return null;
      }
    },
    /** remember = true -> localStorage (giữ sau khi đóng trình duyệt), ngược lại sessionStorage */
    setSession(token, user, remember) {
      this.clear();
      const store = remember ? localStorage : sessionStorage;
      store.setItem(TOKEN_KEY, token);
      store.setItem(USER_KEY, JSON.stringify(user));
    },
    updateUser(user) {
      const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
      store.setItem(USER_KEY, JSON.stringify(user));
    },
    clear() {
      [localStorage, sessionStorage].forEach((s) => {
        s.removeItem(TOKEN_KEY);
        s.removeItem(USER_KEY);
      });
    },
    isAdmin() {
      return this.getUser()?.role === 'ADMIN';
    },
    /** Dùng cho trang cần đăng nhập. Trả về false nếu đã chuyển hướng. */
    requireAuth() {
      if (this.getToken()) return true;
      const next = encodeURIComponent(location.pathname + location.search);
      location.replace(`/login.html?next=${next}`);
      return false;
    },
    /** Dùng cho trang chỉ dành riêng cho ADMIN (vd: Phân quyền). */
    requireAdmin() {
      if (!this.requireAuth()) return false;
      if (this.isAdmin()) return true;
      location.replace('/dashboard.html');
      return false;
    },
    /** Dùng cho trang login/register: đã đăng nhập thì vào thẳng dashboard. */
    redirectIfAuthenticated() {
      if (this.getToken()) location.replace('/dashboard.html');
    },
    logout() {
      this.clear();
      location.href = '/login.html?logout=1';
    },
  };

  // ---------------------------------------------------------------- API
  class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.status = status;
      this.data = data;
    }
  }

  async function request(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = Auth.getToken();
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(`/api${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError('Không thể kết nối máy chủ. Hãy kiểm tra server đang chạy (npm start).', 0);
    }

    const data = await res.json().catch(() => ({}));

    if (res.status === 401 && auth) {
      Auth.clear();
      location.replace('/login.html?expired=1');
      throw new ApiError(data.error || 'Phiên đăng nhập đã hết hạn', 401, data);
    }
    if (!res.ok) throw new ApiError(data.error || `Lỗi ${res.status}`, res.status, data);
    return data;
  }

  const api = {
    get: (path, opts) => request(path, { ...opts, method: 'GET' }),
    post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
    put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
    patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
    del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
  };

  // ---------------------------------------------------------------- Format
  const numberFmt = new Intl.NumberFormat('en-US');
  const fmt = {
    number: (n) => numberFmt.format(Number(n) || 0),
    compact: (n) =>
      new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0),
    /** MB -> "512.4 MB" hoặc "4.22 GB" */
    storage: (mb) => {
      const v = Number(mb) || 0;
      return v >= 1024 ? `${(v / 1024).toFixed(2)} GB` : `${v.toFixed(1)} MB`;
    },
    duration: (sec) => {
      const s = Number(sec) || 0;
      const m = Math.floor(s / 60);
      return `${m}:${String(s % 60).padStart(2, '0')}`;
    },
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------------------------------------------------------------- Icons
  const ICON_PATHS = {
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    list: '<path d="M3 12h.01M3 18h.01M3 6h.01M8 12h13M8 18h13M8 6h13"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    storage: '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    edit: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  };

  function icon(name, className = 'icon') {
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
  }

  /** Thay mọi <i data-icon="name"></i> bằng SVG tương ứng. */
  function renderIcons(root = document) {
    root.querySelectorAll('i[data-icon]').forEach((el) => {
      el.outerHTML = icon(el.dataset.icon, `icon ${el.className}`.trim());
    });
  }

  // ---------------------------------------------------------------- Toast
  function toast(message, type = 'info', timeout = 3000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('role', 'status');
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), timeout);
  }

  // ---------------------------------------------------------------- Misc
  function showAlert(el, message, type = 'error') {
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = message;
    el.hidden = false;
  }
  function hideAlert(el) {
    if (el) el.hidden = true;
  }

  /** Nút hiện/ẩn mật khẩu: <button class="toggle-password" data-target="inputId"> */
  function bindPasswordToggles(root = document) {
    root.querySelectorAll('.toggle-password').forEach((btn) => {
      btn.innerHTML = icon('eye');
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = icon(show ? 'eye-off' : 'eye');
        btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      });
    });
  }

  function setLoading(button, loading, text) {
    if (!button) return;
    if (loading) {
      button.dataset.originalText = button.innerHTML;
      button.disabled = true;
      button.textContent = text || 'Đang xử lý...';
    } else {
      button.disabled = false;
      if (button.dataset.originalText) button.innerHTML = button.dataset.originalText;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderIcons();
    bindPasswordToggles();
  });

  window.App = { Auth, api, ApiError, fmt, escapeHtml, icon, renderIcons, toast, showAlert, hideAlert, setLoading };
})();
