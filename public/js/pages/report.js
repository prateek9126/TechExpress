/* ==========================================================================
   PawRakshak AI Command Center — Citizen Incident Reporting (Multilingual)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('rescue');

  const ASSIST_TEXT = {
    en: {
      banner: 'Report stray animal incidents in English, Hindi, or Odia — saved directly to complaints.json',
      title: 'Citizen Incident Submission Form',
      safety: 'Safety Notice: Do not approach unfamiliar or aggressive animals. Report location safely from a distance.',
      submit: 'Submit Citizen Report'
    },
    hi: {
      banner: 'अंग्रेजी, हिंदी या उड़िया में आवारा पशु घटनाओं की रिपोर्ट दर्ज करें — सीधे complaints.json में सहेजा जाता है',
      title: 'नागरिक घटना रिपोर्ट फॉर्म',
      safety: 'सुरक्षा सूचना: अनजान या आक्रामक पशुओं के पास न जाएँ। सुरक्षित दूरी से सूचना दें।',
      submit: 'नागरिक रिपोर्ट सबमिट करें'
    },
    or: {
      banner: 'ଇଂରାଜୀ, ହିନ୍ଦୀ କିମ୍ବା ଓଡ଼ିଆରେ ବୁଲା ପଶୁ ଘଟଣା ରିପୋର୍ଟ କରନ୍ତୁ — ସିଧାସଳଖ complaints.json ରେ ସଂରକ୍ଷିତ ହୁଏ',
      title: 'ନାଗରିକ ଘଟଣା ରିପୋର୍ଟ ଫର୍ମ',
      safety: 'ସୁରକ୍ଷା ସୂଚନା: ଅପରିଚିତ କିମ୍ବା ଆକ୍ରମଣାତ୍ମକ ପଶୁଙ୍କ ନିକଟକୁ ଯାଆନ୍ତୁ ନାହିଁ। ଦୂରରୁ ସୁରକ୍ଷିତ ଭାବେ ରିପୋର୍ଟ କରନ୍ତୁ।',
      submit: 'ନାଗରିକ ରିପୋର୍ଟ ଦାଖଲ କରନ୍ତୁ'
    }
  };

  function applyReportLang() {
    const lang = window.PawI18n.currentLang || 'en';
    const txt = ASSIST_TEXT[lang] || ASSIST_TEXT.en;
    document.getElementById('rep-assist-banner').textContent = txt.banner;
    document.getElementById('rep-form-title').textContent = txt.title;
    document.getElementById('rep-safety-msg').textContent = txt.safety;
    document.getElementById('rep-submit-btn').innerHTML = `<i data-lucide="send"></i> ${txt.submit}`;
    window.PawChrome.refreshIcons();
  }

  document.querySelectorAll('.cc-lang-btn').forEach((b) => {
    b.addEventListener('click', () => setTimeout(applyReportLang, 20));
  });
  applyReportLang();

  // Priority pills synced with #rep-sev select
  const sevSelect = document.getElementById('rep-sev');
  document.querySelectorAll('#rep-priority-pills .cc-priority-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#rep-priority-pills .cc-priority-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      if (sevSelect) sevSelect.value = pill.dataset.val;
    });
  });

  // Drag-and-drop image upload
  const dropzone = document.getElementById('rep-dropzone');
  const photoInput = document.getElementById('rep-photo');
  const previewWrap = document.getElementById('rep-photo-preview');
  const previewThumb = document.getElementById('rep-photo-thumb');
  const previewName = document.getElementById('rep-photo-name');
  const previewSize = document.getElementById('rep-photo-size');

  function showPhotoPreview(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewThumb.src = ev.target.result;
      previewName.textContent = file.name;
      previewSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;
      previewWrap.style.display = 'flex';
    };
    reader.readAsDataURL(file);
  }

  dropzone?.addEventListener('click', () => photoInput?.click());
  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file && photoInput) {
      const dt = new DataTransfer();
      dt.items.add(file);
      photoInput.files = dt.files;
      showPhotoPreview(file);
    }
  });
  photoInput?.addEventListener('change', (e) => showPhotoPreview(e.target.files?.[0]));
  document.getElementById('rep-photo-clear')?.addEventListener('click', () => {
    if (photoInput) photoInput.value = '';
    previewWrap.style.display = 'none';
  });

  // Interactive Leaflet Street Map
  const CITY_COORDS = {
    Bhubaneswar: [20.2961, 85.8245],
    Cuttack: [20.4625, 85.8830],
    Puri: [19.8135, 85.8312],
    Sambalpur: [21.4669, 83.9812],
    Rourkela: [22.2604, 84.8536]
  };

  const map = L.map('rep-pin-map', {
    center: [20.2961, 85.8245],
    zoom: 14,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const marker = L.marker([20.2961, 85.8245], { draggable: true }).addTo(map);
  const gpsToggle = document.getElementById('rep-gps-toggle');
  const latInput = document.getElementById('rep-lat');
  const lngInput = document.getElementById('rep-lng');

  function updateCoords(lat, lng) {
    latInput.value = Number(lat).toFixed(6);
    lngInput.value = Number(lng).toFixed(6);
  }

  document.getElementById('rep-ulb')?.addEventListener('change', (e) => {
    const c = CITY_COORDS[e.target.value];
    if (c && gpsToggle.checked) {
      marker.setLatLng(c);
      map.setView(c, 14);
      updateCoords(c[0], c[1]);
    }
  });

  gpsToggle?.addEventListener('change', () => {
    const on = gpsToggle.checked;
    latInput.disabled = !on;
    lngInput.disabled = !on;
    if (!on) {
      latInput.value = '';
      lngInput.value = '';
    } else {
      const p = marker.getLatLng();
      updateCoords(p.lat, p.lng);
    }
  });

  document.getElementById('rep-device-gps-btn')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      window.PawChrome.toast('GPS Unavailable', 'Browser geolocation unavailable; click map to pin.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        gpsToggle.checked = true;
        latInput.disabled = false;
        lngInput.disabled = false;
        marker.setLatLng([pos.coords.latitude, pos.coords.longitude]);
        map.setView([pos.coords.latitude, pos.coords.longitude], 15);
        updateCoords(pos.coords.latitude, pos.coords.longitude);
        window.PawChrome.toast('GPS Pin Updated', 'Attached device coordinates.', 'success');
      },
      () => window.PawChrome.toast('GPS Declined', 'Click anywhere on the street map to set optional location.', 'warning')
    );
  });

  map.on('click', (e) => {
    if (!gpsToggle.checked) return;
    marker.setLatLng(e.latlng);
    updateCoords(e.latlng.lat, e.latlng.lng);
  });

  marker.on('dragend', () => {
    if (!gpsToggle.checked) return;
    const pos = marker.getLatLng();
    updateCoords(pos.lat, pos.lng);
  });

  document.getElementById('rep-confirm-dismiss')?.addEventListener('click', () => {
    document.getElementById('rep-confirm-card').style.display = 'none';
  });

  document.getElementById('rep-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(e.target);
      if (!gpsToggle.checked) {
        fd.delete('lat');
        fd.delete('lng');
      }
      const created = await window.PawAPI.post('/api/complaints', fd);

      const confirmCard = document.getElementById('rep-confirm-card');
      document.getElementById('rep-confirm-title').textContent = `Report Submitted — Ticket ${created.ticketCode}`;
      document.getElementById('rep-confirm-desc').textContent = `Priority: ${created.severity} • ${created.ulb} (${created.ward}). Queued in complaints.json for immediate dispatch.`;
      confirmCard.style.display = 'flex';

      e.target.reset();
      previewWrap.style.display = 'none';
      document.querySelectorAll('#rep-priority-pills .cc-priority-pill').forEach((p) => p.classList.toggle('active', p.dataset.val === 'High'));
      if (sevSelect) sevSelect.value = 'High';
      gpsToggle.checked = true;
      latInput.disabled = false;
      lngInput.disabled = false;
      updateCoords(20.2961, 85.8245);
      window.PawChrome.toast('Complaint Submitted', `Ticket ${created.ticketCode} saved to complaints.json.`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      window.PawChrome.toast('Submission Error', err.message, 'error');
    }
  });
});
