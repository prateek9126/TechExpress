/* ==========================================================================
   PawRakshak AI — Backend Fetch API Client (Local + Vercel->Render Ready)
   ========================================================================== */

window.PawAPI = {
  getBaseUrl() {
    if (window.PAWRAKSHAK_API_BASE) return String(window.PAWRAKSHAK_API_BASE).replace(/\/$/, '');
    const saved = localStorage.getItem('pawrakshak_api_base');
    return saved ? saved.replace(/\/$/, '') : '';
  },

  resolveUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    const base = this.getBaseUrl();
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${base}${clean}`;
  },

  getToken() {
    return localStorage.getItem('pawrakshak_jwt') || '';
  },

  getUser() {
    try {
      return JSON.parse(localStorage.getItem('pawrakshak_user') || 'null');
    } catch {
      return null;
    }
  },

  setSession(token, user) {
    localStorage.setItem('pawrakshak_jwt', token);
    localStorage.setItem('pawrakshak_user', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('pawrakshak_jwt');
    localStorage.removeItem('pawrakshak_user');
  },

  async request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = this.getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(this.resolveUrl(path), {
      ...options,
      headers
    });

    let payload = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await res.json();
    } else {
      payload = await res.text();
    }

    if (!res.ok) {
      const msg = (payload && payload.message) || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  },

  get(path) {
    return this.request(path, { method: 'GET' });
  },

  post(path, body) {
    return this.request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body)
    });
  },

  patch(path, body) {
    return this.request(path, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
  },

  del(path) {
    return this.request(path, { method: 'DELETE' });
  }
};
