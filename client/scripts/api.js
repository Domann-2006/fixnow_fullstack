/**
 * scripts/api.js
 * ─────────────────────────────────────────────────────
 * Shared API client. Included in every page via <script src>.
 * Provides:
 *   - API.get / post / put / patch / del — typed fetch wrappers
 *   - Auth — token storage, login, logout, currentUser
 *   - Storage — thin localStorage helpers
 *   - Router — page navigation helpers
 *   - UI — toast notifications, loading states (no UI changes)
 */

const API_BASE = 'https://fixnow-fullstack-backend.onrender.com/api';

// ── Token storage ─────────────────────────────────────
const Auth = {
  getToken: () => localStorage.getItem('fixnow_token'),
  setToken: (t) => localStorage.setItem('fixnow_token', t),
  removeToken: () => localStorage.removeItem('fixnow_token'),

  getUser: () => {
    try { return JSON.parse(localStorage.getItem('fixnow_user')); }
    catch { return null; }
  },
  setUser: (u) => localStorage.setItem('fixnow_user', JSON.stringify(u)),
  removeUser: () => localStorage.removeItem('fixnow_user'),

  isLoggedIn: () => !!localStorage.getItem('fixnow_token'),

  logout() {
    this.removeToken();
    this.removeUser();
    localStorage.removeItem('fixnow_booking_draft');
    window.location.href = '/pages/login.html';
  },

  /** Redirect to login if not authenticated (call at top of protected pages) */
  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = '/pages/login.html';
      return false;
    }
    return true;
  },
};

// ── Core fetch wrapper ────────────────────────────────
const API = {
  async _request(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Auth.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);

    try {
      const res = await fetch(`${API_BASE}${path}`, opts);
      const data = await res.json();

      if (!res.ok) {
        // Surface the server error message to callers
        const err = new Error(data.message || 'Request failed');
        err.status = res.status;
        err.errors = data.errors;
        throw err;
      }
      return data;
    } catch (err) {
      if (err.status === 401) {
        // Token expired — redirect to login
        Auth.logout();
      }
      throw err;
    }
  },

  get:   (path)        => API._request('GET',    path),
  post:  (path, body)  => API._request('POST',   path, body),
  put:   (path, body)  => API._request('PUT',    path, body),
  patch: (path, body)  => API._request('PATCH',  path, body),
  del:   (path)        => API._request('DELETE', path),
};

// ── Session-scoped booking draft (survives page changes) ─
const BookingDraft = {
  get: () => {
    try { return JSON.parse(localStorage.getItem('fixnow_booking_draft')) || {}; }
    catch { return {}; }
  },
  set: (data) => {
    const current = BookingDraft.get();
    localStorage.setItem('fixnow_booking_draft', JSON.stringify({ ...current, ...data }));
  },
  clear: () => localStorage.removeItem('fixnow_booking_draft'),
};

// ── Navigation helper ─────────────────────────────────
const Router = {
  go: (page, params = {}) => {
    const qs = Object.keys(params).length
      ? '?' + new URLSearchParams(params).toString()
      : '';
    window.location.href = `/pages/${page}.html${qs}`;
  },
  params: () => Object.fromEntries(new URLSearchParams(window.location.search)),
};

// ── UI helpers ────────────────────────────────────────
const UI = {
  /**
   * Show a non-intrusive toast notification.
   * Appends a small element to <body> — doesn't touch existing UI.
   */
  toast(message, type = 'info', duration = 3500) {
    const existing = document.getElementById('fixnow-toast');
    if (existing) existing.remove();

    const colours = {
      info:    'bg-[#201f1f] text-[#e5e2e1] border-[#534434]/40',
      success: 'bg-[#003824] text-[#56e5a9] border-[#56e5a9]/30',
      error:   'bg-[#93000a] text-[#ffdad6] border-[#ffdad6]/30',
      warning: 'bg-[#2a1700] text-[#ffc174] border-[#ffc174]/30',
    };

    const icons = { info: 'info', success: 'check_circle', error: 'error', warning: 'warning' };

    const el = document.createElement('div');
    el.id = 'fixnow-toast';
    el.className = `fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-5 py-3 rounded-xl border backdrop-blur-xl shadow-2xl text-sm font-semibold font-['Inter'] transition-all duration-300 opacity-0 ${colours[type] || colours.info}`;
    el.innerHTML = `<span class="material-symbols-outlined text-base">${icons[type] || 'info'}</span>${message}`;
    document.body.appendChild(el);

    // Fade in
    requestAnimationFrame(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
    });

    // Fade out & remove
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, duration);
  },

  /** Replace element's content with a spinner (keep outer element intact) */
  setLoading(el, loading, originalContent = '') {
    if (!el) return;
    if (loading) {
      el.dataset.original = el.innerHTML;
      el.innerHTML = `<span class="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>`;
      el.disabled = true;
    } else {
      el.innerHTML = el.dataset.original || originalContent;
      el.disabled = false;
    }
  },

  /** Show/hide a skeleton loader element */
  skeleton(container, show) {
    if (!container) return;
    container.style.opacity = show ? '0.4' : '1';
    container.style.pointerEvents = show ? 'none' : '';
  },

  /** Format Naira */
  currency(amount) {
    return '₦' + Number(amount).toLocaleString('en-NG');
  },

  /** Render star icons */
  stars(rating, total = 5) {
    let html = '';
    for (let i = 1; i <= total; i++) {
      const filled = i <= Math.round(rating) ? "'FILL' 1" : "'FILL' 0";
      html += `<span class="material-symbols-outlined text-sm text-primary" style="font-variation-settings: ${filled};">star</span>`;
    }
    return html;
  },

  /** Generic error display inside a container (doesn't modify page structure) */
  showError(container, message) {
    if (!container) return;
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <span class="material-symbols-outlined text-5xl text-primary/30">error_outline</span>
        <p class="text-on-surface-variant text-sm">${message}</p>
        <button onclick="window.location.reload()" class="text-primary text-sm font-bold hover:underline">Try again</button>
      </div>`;
  },

  /** Empty state inside a container */
  showEmpty(container, message, icon = 'search_off') {
    if (!container) return;
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <span class="material-symbols-outlined text-5xl text-primary/30">${icon}</span>
        <p class="text-on-surface-variant text-sm">${message}</p>
      </div>`;
  },
};

// ── Inject Material Symbols style globally (already in HTML but safety net) ─
if (!document.getElementById('ms-style')) {
  const s = document.createElement('link');
  s.id = 'ms-style';
  s.rel = 'stylesheet';
  s.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap';
  document.head.appendChild(s);
}
