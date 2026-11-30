/* ==========================================================================
   PawRakshak AI Command Center — Authentication (Login & Register)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('overview');

  async function loadDemoAccounts() {
    const tbody = document.getElementById('demo-accounts-tbody');
    if (!tbody) return;
    try {
      const demos = await window.PawAPI.get('/api/auth/demo-accounts');
      tbody.innerHTML = demos
        .map(
          (u) => `<tr>
                    <td><span class="status-badge status-navy">${u.role}</span></td>
                    <td>${u.name}</td>
                    <td style="font-size:11.5px;">${u.email}</td>
                    <td><button type="button" class="btn btn-xs fill-demo-btn" data-email="${u.email}">Use</button></td>
                  </tr>`
        )
        .join('');

      tbody.querySelectorAll('.fill-demo-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('login-email').value = btn.dataset.email;
          document.getElementById('login-password').value = 'Demo@1234';
          window.PawChrome.toast('Demo Credentials Loaded', `Ready to sign in as ${btn.dataset.email}.`, 'info');
        });
      });
    } catch (_) {}
  }

  document.getElementById('cc-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await window.PawAPI.post('/api/auth/login', {
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
      });
      window.PawAPI.setSession(data.token, data.user);
      window.PawChrome.toast('Authenticated', `Signed in as ${data.user.name} (${data.user.role}).`, 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 500);
    } catch (err) {
      window.PawChrome.toast('Sign In Failed', err.message, 'error');
    }
  });

  document.getElementById('cc-register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = document.getElementById('reg-pass').value;
    const p2 = document.getElementById('reg-pass2').value;
    if (p1 !== p2) {
      window.PawChrome.toast('Validation Error', 'Passwords do not match.', 'error');
      return;
    }
    try {
      const data = await window.PawAPI.post('/api/auth/register', {
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        role: document.getElementById('reg-role').value,
        ulb: document.getElementById('reg-ulb').value,
        phone: document.getElementById('reg-phone').value,
        badgeId: document.getElementById('reg-badge').value,
        password: p1
      });
      window.PawAPI.setSession(data.token, data.user);
      window.PawChrome.toast('Registered', `Account created for ${data.user.name}. Redirecting...`, 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 600);
    } catch (err) {
      window.PawChrome.toast('Registration Failed', err.message, 'error');
    }
  });

  loadDemoAccounts();
});
