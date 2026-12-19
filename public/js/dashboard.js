/**
 * dashboard.js - KPI cards + Bar chart (Top 10) + Line chart (lượt xem theo ngày/tháng)
 */
(function () {
  'use strict';

  const { api, fmt, toast } = window.App;

  if (!window.Chart) {
    toast('Không tải được thư viện Chart.js', 'error');
    return;
  }

  // ---------- Chart.js theme (Light Mode) ----------
  const COLORS = {
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primaryFill: 'rgba(37, 99, 235, 0.10)',
    grid: '#F1F5F9',
    text: '#475569',
    muted: '#94A3B8',
  };
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = COLORS.text;
  Chart.defaults.plugins.legend.display = false;
  Object.assign(Chart.defaults.plugins.tooltip, {
    backgroundColor: '#FFFFFF',
    titleColor: '#0F172A',
    bodyColor: '#475569',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    padding: 10,
    cornerRadius: 8,
    displayColors: false,
  });

  let topChart = null;
  let trendChart = null;
  let currentPeriod = 'day';

  const truncate = (s, n = 28) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

  // ---------- KPI ----------
  async function loadSummary() {
    const s = await api.get('/dashboard/summary');
    document.getElementById('kpi-videos').textContent = fmt.number(s.totalVideos);
    document.getElementById('kpi-views').textContent = fmt.number(s.totalViews);

    const avg = s.totalVideos ? Math.round(s.totalViews / s.totalVideos) : 0;
    document.getElementById('kpi-views-note').textContent = `Trung bình ${fmt.number(avg)} lượt xem / video`;

    const quotaMB = s.storageQuotaGB * 1024;
    const percent = quotaMB ? Math.min(100, (s.totalStorageMB / quotaMB) * 100) : 0;
    document.getElementById('kpi-storage').innerHTML =
      `${fmt.storage(s.totalStorageMB)} <small>/ ${s.storageQuotaGB} GB</small>`;
    document.getElementById('storage-bar').style.width = `${percent.toFixed(1)}%`;
    document.getElementById('storage-note').textContent = `Đã sử dụng ${percent.toFixed(1)}% hạn mức`;
  }

  // ---------- Bar chart: Top 10 ----------
  async function loadTopVideos() {
    const { items } = await api.get('/dashboard/top-videos');
    const ctx = document.getElementById('top-videos-chart');

    const data = {
      labels: items.map((v) => truncate(v.title)),
      datasets: [
        {
          label: 'Lượt xem',
          data: items.map((v) => v.views),
          backgroundColor: COLORS.primary,
          hoverBackgroundColor: COLORS.primaryHover,
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 22,
        },
      ],
    };

    if (topChart) {
      topChart.data = data;
      topChart.$fullTitles = items.map((v) => v.title);
      return topChart.update();
    }

    topChart = new Chart(ctx, {
      type: 'bar',
      data,
      options: {
        indexAxis: 'y', // Horizontal bar để tên video dễ đọc
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            border: { display: false },
            ticks: { callback: (v) => fmt.compact(v), color: COLORS.muted },
          },
          y: { grid: { display: false }, border: { display: false } },
        },
        plugins: {
          tooltip: {
            callbacks: {
              title: (ctxs) => topChart.$fullTitles[ctxs[0].dataIndex],
              label: (c) => `${fmt.number(c.raw)} lượt xem`,
            },
          },
        },
      },
    });
    topChart.$fullTitles = items.map((v) => v.title);
  }

  // ---------- Line chart: Views trend ----------
  function formatLabel(label, period) {
    if (period === 'month') {
      const [y, m] = label.split('-');
      return `T${Number(m)}/${y}`;
    }
    const [, m, d] = label.split('-');
    return `${d}/${m}`;
  }

  async function loadTrend(period = currentPeriod) {
    currentPeriod = period;
    document.querySelectorAll('.segmented button').forEach((b) => {
      b.classList.toggle('active', b.dataset.period === period);
      b.setAttribute('aria-selected', b.dataset.period === period);
    });

    const res = await api.get(`/dashboard/views-trend?period=${period}`);
    const total = res.values.reduce((a, b) => a + b, 0);
    const rangeText = { week: '7 ngày gần nhất', day: '30 ngày gần nhất', month: '12 tháng gần nhất' }[period];
    document.getElementById('trend-subtitle').textContent = `${rangeText} · Tổng ${fmt.number(total)} lượt xem`;

    const data = {
      labels: res.labels.map((l) => formatLabel(l, period)),
      datasets: [
        {
          label: 'Lượt xem',
          data: res.values,
          borderColor: COLORS.primary,
          backgroundColor: COLORS.primaryFill,
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: period === 'day' ? 2.5 : 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#FFFFFF',
          pointBorderColor: COLORS.primary,
          pointBorderWidth: 2,
        },
      ],
    };

    if (trendChart) {
      trendChart.data = data;
      return trendChart.update();
    }

    trendChart = new Chart(document.getElementById('views-trend-chart'), {
      type: 'line',
      data,
      options: {
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: COLORS.muted, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 },
          },
          y: {
            beginAtZero: true,
            grid: { color: COLORS.grid },
            border: { display: false },
            ticks: { callback: (v) => fmt.compact(v), color: COLORS.muted },
          },
        },
        plugins: {
          tooltip: { callbacks: { label: (c) => `${fmt.number(c.raw)} lượt xem` } },
        },
      },
    });
  }

  async function loadAll() {
    const results = await Promise.allSettled([loadSummary(), loadTopVideos(), loadTrend()]);
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) toast(failed.reason?.message || 'Không tải được dữ liệu Dashboard', 'error');
  }

  document.querySelectorAll('.segmented button').forEach((btn) =>
    btn.addEventListener('click', () => {
      loadTrend(btn.dataset.period).catch((err) => toast(err.message, 'error'));
    })
  );

  document.getElementById('refresh-btn').addEventListener('click', async () => {
    await loadAll();
    toast('Đã cập nhật số liệu', 'success');
  });

  loadAll();
})();
