/**
 * auth.js - Xử lý 3 trang: Login, Register, Forgot Password
 */
(function () {
  'use strict';

  const { Auth, api, showAlert, hideAlert, setLoading, toast } = window.App;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/;

  const page = document.body.dataset.page;
  const alertBox = document.getElementById('form-alert');
  const params = new URLSearchParams(location.search);

  function markInvalid(input, invalid) {
    input.classList.toggle('is-invalid', invalid);
    if (invalid) input.focus();
  }
  function clearInvalid(form) {
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  }

  // ============================================================ LOGIN
  function initLogin() {
    const form = document.getElementById('login-form');
    const identifier = document.getElementById('identifier');
    const password = document.getElementById('password');
    const remember = document.getElementById('remember');

    if (params.get('expired')) showAlert(alertBox, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'info');
    if (params.get('logout')) showAlert(alertBox, 'Bạn đã đăng xuất thành công.', 'success');
    if (params.get('registered')) showAlert(alertBox, 'Đăng ký thành công! Hãy đăng nhập bằng tài khoản vừa tạo.', 'success');
    if (params.get('reset')) showAlert(alertBox, 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.', 'success');
    if (params.get('u')) identifier.value = params.get('u');

    document.querySelectorAll('[data-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        identifier.value = btn.dataset.demo;
        password.value = '123456';
        hideAlert(alertBox);
        form.querySelector('button[type="submit"]').focus();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearInvalid(form);
      hideAlert(alertBox);

      if (!identifier.value.trim()) {
        markInvalid(identifier, true);
        return showAlert(alertBox, 'Vui lòng nhập username hoặc email.');
      }
      if (!password.value) {
        markInvalid(password, true);
        return showAlert(alertBox, 'Vui lòng nhập mật khẩu.');
      }

      const submit = form.querySelector('button[type="submit"]');
      setLoading(submit, true, 'Đang đăng nhập...');
      try {
        const data = await api.post(
          '/auth/login',
          { identifier: identifier.value.trim(), password: password.value, remember: remember.checked },
          { auth: false }
        );
        Auth.setSession(data.token, data.user, remember.checked);
        const next = params.get('next');
        const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard.html';
        location.replace(safeNext);
      } catch (err) {
        showAlert(alertBox, err.message);
        password.select();
        setLoading(submit, false);
      }
    });
  }

  // ============================================================ REGISTER
  function initRegister() {
    const form = document.getElementById('register-form');
    const username = document.getElementById('username');
    const email = document.getElementById('email');
    const password = document.getElementById('password');
    const confirm = document.getElementById('confirmPassword');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearInvalid(form);
      hideAlert(alertBox);

      if (!USERNAME_RE.test(username.value.trim())) {
        markInvalid(username, true);
        return showAlert(alertBox, 'Username phải từ 3–30 ký tự, chỉ gồm chữ, số, dấu _ hoặc .');
      }
      if (!EMAIL_RE.test(email.value.trim())) {
        markInvalid(email, true);
        return showAlert(alertBox, 'Email không đúng định dạng.');
      }
      if (password.value.length < 6) {
        markInvalid(password, true);
        return showAlert(alertBox, 'Mật khẩu phải có ít nhất 6 ký tự.');
      }
      if (password.value !== confirm.value) {
        markInvalid(confirm, true);
        return showAlert(alertBox, 'Mật khẩu xác nhận không khớp.');
      }

      const submit = form.querySelector('button[type="submit"]');
      setLoading(submit, true, 'Đang tạo tài khoản...');
      try {
        const data = await api.post(
          '/auth/register',
          { username: username.value.trim(), email: email.value.trim(), password: password.value },
          { auth: false }
        );
        toast(data.message, 'success');
        location.replace(`/login.html?registered=1&u=${encodeURIComponent(data.user.username)}`);
      } catch (err) {
        showAlert(alertBox, err.message);
        setLoading(submit, false);
      }
    });
  }

  // ============================================================ FORGOT PASSWORD
  function initForgot() {
    const requestForm = document.getElementById('request-form');
    const resetForm = document.getElementById('reset-form');
    const email = document.getElementById('email');
    const token = document.getElementById('token');
    const newPassword = document.getElementById('newPassword');
    const confirm = document.getElementById('confirmNewPassword');
    const tokenBox = document.getElementById('token-box');
    const tokenValue = document.getElementById('token-value');
    const step1 = document.getElementById('step-indicator-1');
    const step2 = document.getElementById('step-indicator-2');

    function goToStep(n) {
      requestForm.hidden = n !== 1;
      resetForm.hidden = n !== 2;
      step1.className = `step ${n === 1 ? 'active' : 'done'}`;
      step2.className = `step ${n === 2 ? 'active' : ''}`;
    }

    requestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearInvalid(requestForm);
      hideAlert(alertBox);

      if (!EMAIL_RE.test(email.value.trim())) {
        markInvalid(email, true);
        return showAlert(alertBox, 'Vui lòng nhập email hợp lệ.');
      }

      const submit = requestForm.querySelector('button[type="submit"]');
      setLoading(submit, true, 'Đang gửi...');
      try {
        const data = await api.post('/auth/forgot-password', { email: email.value.trim() }, { auth: false });
        tokenValue.textContent = data.resetToken;
        token.value = data.resetToken;
        tokenBox.hidden = false;
        showAlert(alertBox, data.message, 'info');
        goToStep(2);
        newPassword.focus();
      } catch (err) {
        showAlert(alertBox, err.message);
      } finally {
        setLoading(submit, false);
      }
    });

    document.getElementById('copy-token').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(tokenValue.textContent);
        toast('Đã sao chép mã', 'success');
      } catch {
        token.select();
      }
    });

    document.getElementById('back-to-step1').addEventListener('click', () => {
      hideAlert(alertBox);
      goToStep(1);
      email.focus();
    });

    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearInvalid(resetForm);
      hideAlert(alertBox);

      if (!token.value.trim()) {
        markInvalid(token, true);
        return showAlert(alertBox, 'Vui lòng nhập mã xác nhận.');
      }
      if (newPassword.value.length < 6) {
        markInvalid(newPassword, true);
        return showAlert(alertBox, 'Mật khẩu mới phải có ít nhất 6 ký tự.');
      }
      if (newPassword.value !== confirm.value) {
        markInvalid(confirm, true);
        return showAlert(alertBox, 'Mật khẩu xác nhận không khớp.');
      }

      const submit = resetForm.querySelector('button[type="submit"]');
      setLoading(submit, true, 'Đang cập nhật...');
      try {
        await api.post(
          '/auth/reset-password',
          { token: token.value.trim(), newPassword: newPassword.value },
          { auth: false }
        );
        Auth.clear();
        location.replace('/login.html?reset=1');
      } catch (err) {
        showAlert(alertBox, err.message);
        setLoading(submit, false);
      }
    });
  }

  if (page === 'login') initLogin();
  else if (page === 'register') initRegister();
  else if (page === 'forgot') initForgot();
})();
