/* ==========================================================================
   PawRakshak AI — Shared GovTech Command Center Chrome
   Sticky Header, Lucide Nav Tabs, Notification Panel, IST Clock, User Profile
   ========================================================================== */

window.PawChrome = {
  TABS: [
    { key: 'overview', href: 'index.html', i18n: 'tabOverview', label: 'Overview', icon: 'layout-dashboard' },
    { key: 'registry', href: 'registry.html', i18n: 'tabRegistry', label: 'Animal Registry', icon: 'paw-print' },
    { key: 'passport', href: 'passport.html', i18n: 'tabPassport', label: 'QR Passport', icon: 'qr-code' },
    { key: 'gis', href: 'gis-surveillance.html', i18n: 'tabGis', label: 'GIS Surveillance', icon: 'map-pin' },
    { key: 'ai', href: 'ai-verification.html', i18n: 'tabAi', label: 'AI Verification', icon: 'scan-search' },
    { key: 'vaccination', href: 'vaccination.html', i18n: 'tabVax', label: 'Vaccination & Sterilization', icon: 'syringe' },
    { key: 'rescue', href: 'rescue.html', i18n: 'tabRescue', label: 'Rescue Operations', icon: 'siren' },
    { key: 'analytics', href: 'analytics.html', i18n: 'tabAnalytics', label: 'Analytics', icon: 'bar-chart-3' },
    { key: 'audit', href: 'audit.html', i18n: 'tabAudit', label: 'Audit Trail', icon: 'shield-check' }
  ],

  init(activeTabKey) {
    this.ensureToastStack();
    this.renderHeader(activeTabKey);
    this.renderFooter();
    this.startIstClock();
    this.checkBackendHealth();
    setInterval(() => this.checkBackendHealth(), 15000);
    window.PawI18n.apply();
    this.refreshIcons();
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  animateCounter(el, targetValue, opts = {}) {
    if (!el) return;
    const { suffix = '', decimals = 0, duration = 520 } = opts;
    const num = Number(targetValue);
    if (Number.isNaN(num)) {
      el.textContent = String(targetValue);
      return;
    }

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || duration <= 0) {
      el.textContent = (decimals ? num.toFixed(decimals) : Math.round(num).toLocaleString('en-IN')) + suffix;
      return;
    }

    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = num * eased;
      el.textContent = (decimals ? cur.toFixed(decimals) : Math.round(cur).toLocaleString('en-IN')) + suffix;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = (decimals ? num.toFixed(decimals) : num.toLocaleString('en-IN')) + suffix;
    };
    requestAnimationFrame(step);
  },

  renderHeader(activeTabKey) {
    const headerHost = document.getElementById('cc-header-host');
    if (!headerHost) return;

    const user = window.PawAPI.getUser();
    const initials = user
      ? user.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join('')
      : '';

    const userHtml = user
      ? `
        <div class="cc-popover-wrap">
          <button type="button" class="cc-user-trigger" id="cc-user-toggle" aria-expanded="false">
            <span class="cc-user-avatar">${initials || 'OP'}</span>
            <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${user.name}</span>
            <i data-lucide="chevron-down" style="width:13px;height:13px;color:var(--text-muted);"></i>
          </button>
          <div class="cc-dropdown-menu" id="cc-user-menu" style="width:270px;">
            <div class="cc-dropdown-header">
              <div>
                <div style="font-size:13px;font-weight:800;color:var(--navy-900);">${user.name}</div>
                <div style="font-size:11px;color:var(--text-muted);">${user.email}</div>
              </div>
              <span class="status-badge status-teal">${user.role.replace('_', ' ').toUpperCase()}</span>
            </div>
            <div class="cc-sysinfo-row"><span>Jurisdiction ULB</span><strong>${user.ulb}</strong></div>
            <div class="cc-sysinfo-row"><span>Badge / ID</span><strong>${user.badgeId || 'OD-GOV-01'}</strong></div>
            <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px;">
              <a href="report.html" class="btn btn-xs" style="justify-content:flex-start;"><i data-lucide="file-plus-2"></i> Citizen Incident Portal</a>
              <a href="login.html" class="btn btn-xs" style="justify-content:flex-start;"><i data-lucide="repeat"></i> Switch Operator Account</a>
              <button type="button" id="cc-logout-btn" class="btn btn-red btn-xs" style="justify-content:flex-start;"><i data-lucide="log-out"></i> Sign Out</button>
            </div>
          </div>
        </div>
      `
      : `<a href="login.html" class="btn btn-navy btn-xs"><i data-lucide="log-in"></i> Operator Sign In</a>`;

    const tabsHtml = this.TABS.map(
      (t) =>
        `<a href="${t.href}" class="cc-nav-tab ${t.key === activeTabKey ? 'active' : ''}">
          <i data-lucide="${t.icon}"></i>
          <span data-i18n="${t.i18n}">${t.label}</span>
        </a>`
    ).join('');

    headerHost.innerHTML = `
      <header class="cc-header">
        <div class="cc-header-top">
          <a href="index.html" class="cc-brand">
            <div class="cc-emblem" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <circle cx="9.5" cy="10" r="1" fill="currentColor"/>
                <circle cx="14.5" cy="10" r="1" fill="currentColor"/>
                <circle cx="12" cy="8.5" r="1" fill="currentColor"/>
                <path d="M9.5 14.5c0-1.4 1.1-2.5 2.5-2.5s2.5 1.1 2.5 2.5c0 .8-.7 1.5-1.5 1.5h-2c-.8 0-1.5-.7-1.5-1.5z" fill="currentColor"/>
              </svg>
            </div>
            <div class="cc-brand-titles">
              <div class="cc-brand-row">
                <span class="cc-brand-main" data-i18n="hdrMain">PAWRAKSHAK AI</span>
                <span class="cc-brand-gov-tag">Odisha ULB Command</span>
              </div>
              <span class="cc-brand-sub" data-i18n="hdrSub">Odisha Animal Health &amp; Zoonotic Risk Surveillance System</span>
            </div>
          </a>

          <div class="cc-header-right">
            <div class="cc-status-pill" id="cc-backend-status" title="Live Express Backend Connectivity">
              <span class="cc-status-dot"></span>
              <span id="cc-backend-status-text">CHECKING</span>
            </div>

            <div class="cc-clock" title="Indian Standard Time (Asia/Kolkata)">
              <i data-lucide="clock" style="width:13px;height:13px;color:var(--teal-600);"></i>
              <span id="cc-ist-clock">--:--:-- IST</span>
            </div>

            <div class="cc-lang-group" role="group" aria-label="Language Switcher">
              <button type="button" class="cc-lang-btn" data-lang="en">EN</button>
              <button type="button" class="cc-lang-btn" data-lang="hi">हिं</button>
              <button type="button" class="cc-lang-btn" data-lang="or">ଓ</button>
            </div>

            <!-- Functional Notification Panel -->
            <div class="cc-popover-wrap">
              <button type="button" class="cc-icon-btn" id="cc-notif-toggle" aria-label="Notifications" title="Surveillance Alerts & Notifications">
                <i data-lucide="bell"></i>
                <span class="cc-notif-badge hidden" id="cc-notif-count">0</span>
              </button>
              <div class="cc-dropdown-menu" id="cc-notif-menu">
                <div class="cc-dropdown-header">
                  <span class="cc-dropdown-title">Surveillance Alerts</span>
                  <span class="status-badge status-navy" id="cc-notif-unread-pill">0 Unread</span>
                </div>
                <div class="cc-notif-list" id="cc-notif-list">
                  <div style="font-size:12px;color:var(--text-muted);padding:10px 0;text-align:center;">Loading notifications...</div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid var(--border-light);">
                  <a href="gis-surveillance.html" class="btn btn-xs"><i data-lucide="map"></i> Open GIS Map</a>
                  <a href="rescue.html" class="btn btn-navy btn-xs"><i data-lucide="siren"></i> Rescue Queue</a>
                </div>
              </div>
            </div>

            <!-- System Diagnostics Popover -->
            <div class="cc-popover-wrap">
              <button type="button" class="cc-icon-btn" id="cc-sysinfo-toggle" title="System Status & Diagnostics">
                <i data-lucide="activity"></i>
                <span class="cc-sys-btn-label" style="font-size:11.5px;">System</span>
              </button>
              <div class="cc-dropdown-menu" id="cc-sysinfo-menu" style="width:295px;">
                <div class="cc-dropdown-header">
                  <span class="cc-dropdown-title">Command Center Diagnostics</span>
                  <span class="status-badge status-teal">v2.0</span>
                </div>
                <div class="cc-sysinfo-row"><span>Engine</span><strong>Node.js + Express</strong></div>
                <div class="cc-sysinfo-row"><span>Persistence</span><strong>Local JSON (11 Files)</strong></div>
                <div class="cc-sysinfo-row"><span>Jurisdiction</span><strong>5 Odisha ULBs (Demo)</strong></div>
                <div class="cc-sysinfo-row"><span>Active Operator</span><strong id="sysinfo-user">${user ? user.name : 'Guest (Read-Only)'}</strong></div>
                <div class="cc-sysinfo-row"><span>Server Status</span><strong id="sysinfo-health">Checking...</strong></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
                  <a href="report.html" class="btn btn-xs"><i data-lucide="megaphone"></i> Citizen Report</a>
                  <a href="audit.html" class="btn btn-xs"><i data-lucide="shield-check"></i> Audit Logs</a>
                </div>
              </div>
            </div>

            ${userHtml}

            <button type="button" class="cc-mobile-toggle" id="cc-mobile-nav-btn" aria-label="Toggle Navigation Menu">
              <i data-lucide="menu"></i>
            </button>
          </div>
        </div>

        <div class="cc-nav-wrap" id="cc-nav-wrap">
          <nav class="cc-nav-bar" aria-label="Command Center Modules">
            ${tabsHtml}
          </nav>
        </div>
      </header>
      <div id="cc-alert-host"></div>
    `;

    document.querySelectorAll('.cc-lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => window.PawI18n.setLang(btn.dataset.lang));
    });

    const menus = [
      { btn: 'cc-notif-toggle', menu: 'cc-notif-menu' },
      { btn: 'cc-sysinfo-toggle', menu: 'cc-sysinfo-menu' },
      { btn: 'cc-user-toggle', menu: 'cc-user-menu' }
    ];

    const closeAllMenus = (exceptId) => {
      menus.forEach((m) => {
        if (m.menu !== exceptId) {
          document.getElementById(m.menu)?.classList.remove('open');
        }
      });
    };

    menus.forEach((m) => {
      const btnEl = document.getElementById(m.btn);
      const menuEl = document.getElementById(m.menu);
      btnEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menuEl?.classList.contains('open');
        closeAllMenus(m.menu);
        menuEl?.classList.toggle('open', !isOpen);
      });
      menuEl?.addEventListener('click', (e) => e.stopPropagation());
    });

    document.addEventListener('click', () => closeAllMenus(null));

    document.getElementById('cc-mobile-nav-btn')?.addEventListener('click', () => {
      document.getElementById('cc-nav-wrap')?.classList.toggle('mobile-open');
    });

    document.getElementById('cc-logout-btn')?.addEventListener('click', () => {
      window.PawAPI.clearSession();
      this.toast('Signed Out', 'Operator session cleared.', 'info');
      setTimeout(() => window.location.reload(), 400);
    });

    this.loadNotifications();
  },

  async loadNotifications() {
    const host = document.getElementById('cc-alert-host');
    const listEl = document.getElementById('cc-notif-list');
    const countBadge = document.getElementById('cc-notif-count');
    const unreadPill = document.getElementById('cc-notif-unread-pill');

    try {
      const notes = await window.PawAPI.get('/api/notifications');
      const unread = notes.filter((n) => !n.read);

      if (countBadge) {
        countBadge.textContent = String(unread.length);
        countBadge.classList.toggle('hidden', unread.length === 0);
      }
      if (unreadPill) {
        unreadPill.textContent = `${unread.length} Unread`;
      }

      if (listEl) {
        listEl.innerHTML = notes.length
          ? notes
              .map(
                (n) => `
                <div class="cc-notif-item ${n.level === 'critical' ? 'critical' : n.level === 'warning' ? 'warning' : ''} ${n.read ? 'read' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="color:var(--navy-900);">${n.ulb}</strong>
                    <span style="font-size:10.5px;color:var(--text-muted);">${this.formatIst(n.createdAt)}</span>
                  </div>
                  <div style="font-weight:700;margin:2px 0;color:var(--text-primary);">${n.title}</div>
                  <div style="color:var(--text-secondary);font-size:11px;line-height:1.35;">${n.message}</div>
                  ${
                    !n.read
                      ? `<div style="margin-top:6px;">
                           <button type="button" class="btn btn-xs notif-mark-read" data-id="${n.id}">Mark as Read</button>
                         </div>`
                      : ''
                  }
                </div>
              `
              )
              .join('')
          : `<div style="font-size:12px;color:var(--text-muted);padding:12px 0;text-align:center;">No active surveillance alerts.</div>`;

        listEl.querySelectorAll('.notif-mark-read').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await window.PawAPI.patch(`/api/notifications/${btn.dataset.id}/read`, {});
              this.toast('Notification Updated', 'Marked as read in notifications.json.', 'success');
              this.loadNotifications();
            } catch (err) {
              this.toast('Update Failed', err.message, 'warning');
            }
          });
        });
      }

      if (host) {
        const top = unread[0];
        if (!top) {
          host.innerHTML = '';
        } else {
          host.innerHTML = `
            <div class="cc-alert-strip ${top.level === 'critical' ? 'critical' : ''}">
              <div class="cc-alert-strip-inner">
                <div style="display:flex;align-items:center;gap:8px;">
                  <i data-lucide="alert-triangle" style="width:16px;height:16px;"></i>
                  <span><strong>[DEMO SURVEILLANCE ALERT &bull; ${top.ulb.toUpperCase()}]</strong> ${top.title} — ${top.message}</span>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <a href="gis-surveillance.html" class="btn btn-xs"><i data-lucide="map-pin"></i> View on GIS Map</a>
                  <button type="button" class="btn btn-xs" id="ack-alert-btn" data-id="${top.id}"><i data-lucide="check"></i> Acknowledge</button>
                </div>
              </div>
            </div>
          `;
          document.getElementById('ack-alert-btn')?.addEventListener('click', async (e) => {
            const id = e.currentTarget.dataset.id;
            try {
              await window.PawAPI.patch(`/api/notifications/${id}/read`, {});
              this.toast('Alert Acknowledged', 'Marked notification as read in notifications.json.', 'success');
              this.loadNotifications();
            } catch (err) {
              this.toast('Notice', err.message, 'warning');
            }
          });
        }
      }
      this.refreshIcons();
    } catch (_) {
      // Offline state handled by health heartbeat
    }
  },

  startIstClock() {
    const el = document.getElementById('cc-ist-clock');
    if (!el) return;
    const tick = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const timeStr = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      el.textContent = `${dateStr} • ${timeStr} IST`;
    };
    tick();
    setInterval(tick, 1000);
  },

  async checkBackendHealth() {
    const pill = document.getElementById('cc-backend-status');
    const txt = document.getElementById('cc-backend-status-text');
    const sysHealth = document.getElementById('sysinfo-health');
    if (!pill || !txt) return;

    try {
      const res = await fetch(window.PawAPI.resolveUrl('/api/health'), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      pill.className = 'cc-status-pill online';
      txt.textContent = 'API ONLINE (DEMO)';
      if (sysHealth) sysHealth.textContent = `ONLINE (Uptime ${data.uptimeSeconds}s • Local JSON)`;
    } catch (_) {
      pill.className = 'cc-status-pill offline';
      txt.textContent = 'API OFFLINE';
      if (sysHealth) sysHealth.textContent = 'OFFLINE (Backend Unreachable)';
    }
  },

  renderFooter() {
    const host = document.getElementById('cc-footer-host');
    if (!host) return;
    host.innerHTML = `
      <footer class="cc-footer">
        <div class="cc-footer-inner">
          <span><strong>PAWRAKSHAK AI</strong> &bull; Odisha Animal Health &amp; Zoonotic Risk Surveillance System (Bhubaneswar, Cuttack, Puri, Sambalpur, Rourkela)</span>
          <span>Local JSON Persistence &bull; Demonstration Records Labelled [DEMO] &bull; Experimental AI Clearly Marked</span>
        </div>
      </footer>
    `;
  },

  ensureToastStack() {
    if (!document.getElementById('cc-toast-stack')) {
      const div = document.createElement('div');
      div.id = 'cc-toast-stack';
      div.className = 'cc-toast-stack';
      document.body.appendChild(div);
    }
  },

  toast(title, message, type = 'info') {
    this.ensureToastStack();
    const stack = document.getElementById('cc-toast-stack');
    const iconMap = {
      success: { name: 'check-circle-2', color: 'var(--status-green)' },
      error: { name: 'x-circle', color: 'var(--status-red)' },
      warning: { name: 'alert-triangle', color: 'var(--status-orange)' },
      info: { name: 'info', color: 'var(--teal-600)' }
    };
    const ic = iconMap[type] || iconMap.info;
    const el = document.createElement('div');
    el.className = `cc-toast ${type}`;
    el.innerHTML = `
      <i data-lucide="${ic.name}" style="width:18px;height:18px;color:${ic.color};margin-top:1px;"></i>
      <div style="flex:1;min-width:0;">
        <strong style="display:block;color:var(--navy-900);margin-bottom:2px;">${title}</strong>
        <span style="color:var(--text-secondary);font-size:12px;">${message}</span>
      </div>
    `;
    stack.appendChild(el);
    this.refreshIcons();
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(12px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, 4000);
  },

  formatIst(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }
};
