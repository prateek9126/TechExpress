/* ==========================================================================
   PawRakshak AI Command Center — TensorFlow.js COCO-SSD & Feature Matching
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('ai');

  const previewImg = document.getElementById('ai-preview-img');
  const previewVideo = document.getElementById('ai-preview-video');
  const overlayCanvas = document.getElementById('ai-overlay-canvas');
  const stageBox = document.getElementById('ai-stage-box');
  const modelStatusEl = document.getElementById('tf-model-status');

  let cocoModel = null;
  let camStream = null;
  let uploadedFile = null;
  let registeredAnimals = [];
  let allVaccinations = [];
  let lastDetections = [];
  let lastTopMatch = null;
  let lastDominantTraits = '';

  function setPipelineStep(stepNum, isDoneAll = false) {
    document.querySelectorAll('#ai-pipeline .ai-step').forEach((el) => {
      const n = Number(el.dataset.step);
      el.classList.remove('active', 'done');
      if (isDoneAll || n < stepNum) el.classList.add('done');
      else if (n === stepNum) el.classList.add('active');
    });
  }

  function clearOverlay() {
    const ctx = overlayCanvas.getContext('2d');
    overlayCanvas.width = stageBox.clientWidth;
    overlayCanvas.height = stageBox.clientHeight;
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  }

  function drawBoundingBoxes(predictions) {
    const ctx = overlayCanvas.getContext('2d');
    const boxW = stageBox.clientWidth;
    const boxH = stageBox.clientHeight;
    overlayCanvas.width = boxW;
    overlayCanvas.height = boxH;
    ctx.clearRect(0, 0, boxW, boxH);

    const natW = previewImg.naturalWidth || 1;
    const natH = previewImg.naturalHeight || 1;
    const scale = Math.min(boxW / natW, boxH / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    const offX = (boxW - drawW) / 2;
    const offY = (boxH - drawH) / 2;

    predictions.forEach((p) => {
      const [x, y, w, h] = p.bbox;
      const rx = offX + x * scale;
      const ry = offY + y * scale;
      const rw = w * scale;
      const rh = h * scale;

      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rx, ry, rw, rh);

      const label = `${p.class.toUpperCase()} ${(p.score * 100).toFixed(1)}%`;
      ctx.font = 'bold 11px "Plus Jakarta Sans", Inter, sans-serif';
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = '#0b2239';
      ctx.fillRect(rx, Math.max(0, ry - 22), tw, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, rx + 6, Math.max(15, ry - 7));
    });
  }

  /* Extract real 24-dim normalized color + spatial grid feature vector */
  function extractImageFeatures(imgElement) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imgElement, 0, 0, 48, 48);
    const data = ctx.getImageData(0, 0, 48, 48).data;

    const vec = new Array(24).fill(0);
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let pxCount = 0;

    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const idx = (y * 48 + x) * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const q = (y >= 24 ? 2 : 0) + (x >= 24 ? 1 : 0);
        vec[q * 3] += r;
        vec[q * 3 + 1] += g;
        vec[q * 3 + 2] += b;

        const lum = Math.min(11, Math.floor(((r + g + b) / 3) * 12));
        vec[12 + lum] += 1;

        rSum += r;
        gSum += g;
        bSum += b;
        pxCount += 1;
      }
    }

    for (let i = 0; i < 12; i++) vec[i] /= pxCount / 4;
    for (let i = 12; i < 24; i++) vec[i] /= pxCount;

    const avgR = (rSum / pxCount) * 255;
    const avgG = (gSum / pxCount) * 255;
    const avgB = (bSum / pxCount) * 255;

    let coatEstimate = 'Mixed / Multi-Tone';
    if (avgR > 165 && avgG > 145 && avgB > 120) coatEstimate = 'Light Cream / Fawn';
    else if (avgR > avgB + 35 && avgG > avgB + 15) coatEstimate = 'Golden-Brown / Tan';
    else if (avgR < 75 && avgG < 75 && avgB < 75) coatEstimate = 'Dark / Black & Tan';

    const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
    return {
      vector: vec.map((v) => v / norm),
      coatEstimate
    };
  }

  function cosineSimilarity(a, b) {
    let dot = 0;
    for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return Math.max(0, Math.min(100, Number((dot * 100).toFixed(1))));
  }

  function loadImageAsync(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function renderCandidateVaccinations(tagId) {
    const tbody = document.getElementById('ai-cand-vax-tbody');
    const records = allVaccinations.filter((v) => v.tagId === tagId);
    if (!records.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--text-muted);text-align:center;">No vaccination entries in vaccinations.json for ${tagId}.</td></tr>`;
      return;
    }
    tbody.innerHTML = records
      .map(
        (v) => `<tr>
                  <td><strong>${v.tagId}</strong></td>
                  <td>${v.vaccineType}</td>
                  <td>${v.dateAdministered}</td>
                  <td>${v.nextDueDate}</td>
                  <td><span class="status-badge ${v.status === 'Valid' ? 'status-green' : 'status-orange'}">${v.status}</span></td>
                </tr>`
      )
      .join('');
  }

  async function ensureModelLoaded() {
    if (cocoModel) return cocoModel;
    if (typeof cocoSsd === 'undefined') {
      throw new Error('TensorFlow.js COCO-SSD library not loaded.');
    }
    modelStatusEl.textContent = 'Loading COCO-SSD...';
    modelStatusEl.className = 'status-badge status-orange';
    cocoModel = await cocoSsd.load();
    modelStatusEl.textContent = 'TF.js COCO-SSD Ready';
    modelStatusEl.className = 'status-badge status-green';
    return cocoModel;
  }

  async function runAiAnalysis() {
    const runBtn = document.getElementById('ai-run-btn');
    runBtn.disabled = true;
    runBtn.innerHTML = '<i data-lucide="loader-2"></i> Analyzing...';
    stageBox.classList.add('scanning');
    setPipelineStep(3);

    try {
      const model = await ensureModelLoaded();
      const rawPredictions = await model.detect(previewImg);
      const animalPreds = rawPredictions.filter((p) => p.class === 'dog' || p.class === 'cat');
      lastDetections = animalPreds;

      drawBoundingBoxes(animalPreds);

      const count = animalPreds.length;
      const topDet = animalPreds[0] || null;
      const confText = topDet ? `${(topDet.score * 100).toFixed(1)}%` : '0.0% (None)';
      const speciesList = [...new Set(animalPreds.map((p) => p.class.toUpperCase()))].join(', ') || 'No dog/cat detected';

      document.getElementById('ai-det-conf').textContent = confText;
      document.getElementById('ai-det-count').textContent = String(count);
      document.getElementById('ai-det-species').textContent = speciesList;
      document.getElementById('ai-r-species').innerHTML = topDet
        ? `<span class="status-badge status-green">${speciesList}</span> <span style="font-size:11.5px;color:var(--text-secondary);">(${count} animal${count > 1 ? 's' : ''} detected by COCO-SSD)</span>`
        : `<span class="status-badge status-red">No dog or cat detected</span>`;

      if (count > 0) setPipelineStep(2);

      const queryFeat = extractImageFeatures(previewImg);
      lastDominantTraits = `Estimated Coat Tone: ${queryFeat.coatEstimate} • Experimental Visual Descriptor`;
      document.getElementById('ai-r-traits').textContent = lastDominantTraits;

      setPipelineStep(4);

      const qrOverride = document.getElementById('ai-qr-input').value.trim().toUpperCase();
      const scored = [];
      for (const a of registeredAnimals) {
        let sim = 0;
        try {
          const refImg = await loadImageAsync(a.photoUrl);
          const refFeat = extractImageFeatures(refImg);
          sim = cosineSimilarity(queryFeat.vector, refFeat.vector);
        } catch {
          sim = 0;
        }
        const isQrMatch = qrOverride && a.tagId.toUpperCase() === qrOverride;
        scored.push({ animal: a, similarity: sim, isQrMatch });
      }

      scored.sort((x, y) => {
        if (x.isQrMatch && !y.isQrMatch) return -1;
        if (!x.isQrMatch && y.isQrMatch) return 1;
        return y.similarity - x.similarity;
      });

      const topMatches = scored.slice(0, 3);
      lastTopMatch = topMatches[0] || null;

      if (qrOverride && topMatches[0]?.isQrMatch) {
        document.getElementById('ai-qr-match-status').innerHTML = `<span class="status-badge status-green">QR Matched: ${qrOverride}</span>`;
      } else if (qrOverride) {
        document.getElementById('ai-qr-match-status').innerHTML = `<span class="status-badge status-orange">QR Tag ${qrOverride} not in registry</span>`;
      } else {
        document.getElementById('ai-qr-match-status').textContent = 'No QR override entered';
      }

      const candListEl = document.getElementById('ai-candidates-list');
      candListEl.innerHTML = topMatches
        .map((m, idx) => {
          const simCls = m.similarity >= 85 ? 'status-green' : m.similarity >= 65 ? 'status-orange' : 'status-red';
          const barCls = m.similarity >= 85 ? 'green' : m.similarity >= 65 ? 'orange' : 'red';
          return `
            <div class="ai-match-card ${idx === 0 ? 'selected' : ''}" data-tag="${m.animal.tagId}" style="cursor:pointer;">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <img src="${m.animal.photoUrl}" alt="${m.animal.tagId}" style="width:46px;height:46px;object-fit:cover;border-radius:6px;border:1px solid var(--border-thin);flex-shrink:0;">
                <div style="min-width:0;">
                  <strong style="color:var(--navy-900);display:block;">${m.animal.tagId} &mdash; ${m.animal.name}</strong>
                  <div style="font-size:11px;color:var(--text-muted);">${m.animal.ulb} &bull; ${m.animal.ward} &bull; ARV: ${m.animal.arvStatus}</div>
                  <div class="cc-progress" style="margin-top:5px;width:160px;max-width:100%;">
                    <div class="cc-progress-fill ${barCls}" style="width:${m.similarity}%"></div>
                  </div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <span class="status-badge ${simCls}">Similarity: ${m.similarity}%</span>
                ${m.isQrMatch ? '<div style="margin-top:4px;"><span class="status-badge status-navy">QR Match</span></div>' : ''}
              </div>
            </div>
          `;
        })
        .join('');

      candListEl.querySelectorAll('.ai-match-card').forEach((card) => {
        card.addEventListener('click', () => {
          candListEl.querySelectorAll('.ai-match-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          const picked = scored.find((s) => s.animal.tagId === card.dataset.tag);
          if (picked) {
            lastTopMatch = picked;
            renderCandidateVaccinations(picked.animal.tagId);
          }
        });
      });

      if (lastTopMatch) {
        renderCandidateVaccinations(lastTopMatch.animal.tagId);
      }

      const verdictBadge = document.getElementById('ai-verdict-badge');
      if (count > 0 && lastTopMatch) {
        verdictBadge.className = 'status-badge status-orange';
        verdictBadge.textContent = 'Awaiting Officer Verification';
      } else {
        verdictBadge.className = 'status-badge status-red';
        verdictBadge.textContent = 'No Animal Detected';
      }
    } catch (err) {
      window.PawChrome.toast('AI Analysis Error', err.message, 'error');
    } finally {
      stageBox.classList.remove('scanning');
      runBtn.disabled = false;
      runBtn.innerHTML = '<i data-lucide="play"></i> Run AI Analysis';
      window.PawChrome.refreshIcons();
    }
  }

  async function submitOfficerDecision(status) {
    const topDet = lastDetections[0] || null;
    const fd = new FormData();
    if (uploadedFile) fd.append('image', uploadedFile);
    else fd.append('existingPhotoUrl', previewImg.getAttribute('src') || 'assets/images/passport-dog-1.jpg');

    const qrVal = document.getElementById('ai-qr-input').value.trim().toUpperCase();
    const matchedTag = qrVal || lastTopMatch?.animal?.tagId || 'UNMATCHED';

    fd.append('tagId', matchedTag);
    fd.append('ulb', document.getElementById('ai-log-ulb').value);
    fd.append('ward', document.getElementById('ai-log-ward').value);
    fd.append('detectedSpecies', document.getElementById('ai-det-species').textContent);
    fd.append('animalCount', String(lastDetections.length));
    if (topDet) fd.append('detectionConfidence', (topDet.score * 100).toFixed(1));
    if (lastTopMatch) fd.append('similarityScore', String(lastTopMatch.similarity));
    fd.append('visibleCharacteristics', lastDominantTraits || 'Manual officer inspection');
    fd.append('aiStatus', status);

    try {
      await window.PawAPI.post('/api/ai-verify', fd);
      setPipelineStep(5, true);
      const badge = document.getElementById('ai-verdict-badge');
      badge.className = `status-badge ${status === 'Verified' ? 'status-green' : 'status-red'}`;
      badge.textContent = `Officer: ${status}`;
      window.PawChrome.toast('Verification Saved', `Saved ${matchedTag} (${status}) to sightings.json & auditLogs.json.`, 'success');
      loadSightingsQueue();
    } catch (err) {
      window.PawChrome.toast('Save Error', err.message, 'error');
    }
  }

  async function loadSightingsQueue() {
    try {
      const list = await window.PawAPI.get('/api/sightings');
      document.getElementById('ai-queue-count').textContent = `${list.length} Sightings`;
      const tbody = document.getElementById('ai-sightings-tbody');
      tbody.innerHTML = list
        .map((s) => {
          const cls = s.aiStatus === 'Verified' ? 'status-green' : s.aiStatus === 'Flagged' ? 'status-red' : 'status-orange';
          return `
            <tr>
              <td><img src="${s.photoUrl}" alt="${s.tagId}" style="width:44px;height:44px;object-fit:cover;border-radius:6px;border:1px solid var(--border-thin);"></td>
              <td><strong>${s.tagId}</strong><div style="font-size:11px;color:var(--text-muted);">${s.ulb} &bull; ${s.ward}</div></td>
              <td>${s.detectedSpecies || 'Canine'} <div style="font-size:11px;color:var(--text-muted);">Count: ${s.animalCount ?? 1}</div></td>
              <td>
                <div>Conf: <strong>${s.aiConfidence !== null && s.aiConfidence !== undefined ? s.aiConfidence + '%' : '—'}</strong></div>
                <div style="font-size:11px;color:var(--text-muted);">Sim: ${s.similarityScore !== null && s.similarityScore !== undefined ? s.similarityScore + '%' : '—'}</div>
              </td>
              <td style="font-size:11.5px;">${s.detectedFeatures}</td>
              <td><span class="status-badge ${cls}">${s.aiStatus}</span></td>
              <td>
                <div style="display:flex;gap:5px;">
                  <button type="button" class="btn btn-green btn-xs q-decide-btn" data-id="${s.id}" data-status="Verified">Verify</button>
                  <button type="button" class="btn btn-red btn-xs q-decide-btn" data-id="${s.id}" data-status="Flagged">Flag</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      tbody.querySelectorAll('.q-decide-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            await window.PawAPI.patch(`/api/sightings/${b.dataset.id}`, { aiStatus: b.dataset.status });
            window.PawChrome.toast('Sighting Updated', `Marked ${b.dataset.status} in sightings.json.`, 'success');
            loadSightingsQueue();
          } catch (err) {
            window.PawChrome.toast('Staff Sign-In Required', err.message, 'warning');
          }
        });
      });
    } catch (_) {}
  }

  function loadPreviewFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    uploadedFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewVideo.style.display = 'none';
      previewImg.style.display = 'block';
      previewImg.src = ev.target.result;
      clearOverlay();
      setPipelineStep(1);
      window.PawChrome.toast('Image Loaded', 'Click "Run AI Analysis" to detect animals and match features.', 'info');
    };
    reader.readAsDataURL(file);
  }

  document.getElementById('ai-upload-input')?.addEventListener('change', (e) => {
    loadPreviewFile(e.target.files?.[0]);
  });

  // Drag & Drop onto visual stage
  stageBox?.addEventListener('dragover', (e) => {
    e.preventDefault();
    stageBox.classList.add('dragover');
  });
  stageBox?.addEventListener('dragleave', () => stageBox.classList.remove('dragover'));
  stageBox?.addEventListener('drop', (e) => {
    e.preventDefault();
    stageBox.classList.remove('dragover');
    loadPreviewFile(e.dataTransfer?.files?.[0]);
  });

  // Sample photo buttons
  document.querySelectorAll('.ai-sample-img-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      uploadedFile = null;
      previewVideo.style.display = 'none';
      previewImg.style.display = 'block';
      previewImg.src = btn.dataset.src;
      document.getElementById('ai-qr-input').value = btn.dataset.qr || '';
      clearOverlay();
      setPipelineStep(1);
    });
  });

  // Camera Preview Toggle
  const camToggle = document.getElementById('ai-cam-toggle');
  const captureBtn = document.getElementById('ai-capture-btn');
  camToggle?.addEventListener('click', async () => {
    if (camStream) {
      camStream.getTracks().forEach((t) => t.stop());
      camStream = null;
      previewVideo.style.display = 'none';
      previewImg.style.display = 'block';
      captureBtn.style.display = 'none';
      camToggle.innerHTML = '<i data-lucide="camera"></i> Camera Preview';
      window.PawChrome.refreshIcons();
      return;
    }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      previewVideo.srcObject = camStream;
      previewImg.style.display = 'none';
      previewVideo.style.display = 'block';
      captureBtn.style.display = 'inline-flex';
      camToggle.innerHTML = '<i data-lucide="video-off"></i> Stop Camera';
      window.PawChrome.refreshIcons();
      clearOverlay();
    } catch {
      window.PawChrome.toast('Camera Unavailable', 'Use Upload Image or Sample Field Images.', 'warning');
    }
  });

  captureBtn?.addEventListener('click', () => {
    const c = document.createElement('canvas');
    c.width = previewVideo.videoWidth || 640;
    c.height = previewVideo.videoHeight || 480;
    c.getContext('2d').drawImage(previewVideo, 0, 0, c.width, c.height);
    c.toBlob((blob) => {
      if (blob) uploadedFile = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
    }, 'image/jpeg');
    previewImg.src = c.toDataURL('image/jpeg');
    previewVideo.style.display = 'none';
    previewImg.style.display = 'block';
    setPipelineStep(1);
    window.PawChrome.toast('Frame Captured', 'Click Run AI Analysis to detect animal.', 'info');
  });

  // Full-Screen Preview Modal
  const fsModal = document.getElementById('ai-fullscreen-modal');
  document.getElementById('ai-fullscreen-btn')?.addEventListener('click', () => {
    const fsCanvas = document.getElementById('ai-fs-canvas');
    const w = previewImg.naturalWidth || 720;
    const h = previewImg.naturalHeight || 480;
    fsCanvas.width = w;
    fsCanvas.height = h;
    const ctx = fsCanvas.getContext('2d');
    ctx.drawImage(previewImg, 0, 0, w, h);
    lastDetections.forEach((p) => {
      const [x, y, bw, bh] = p.bbox;
      ctx.strokeStyle = '#14b8a6';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = '#0b2239';
      ctx.fillRect(x, Math.max(0, y - 28), 190, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.fillText(`${p.class.toUpperCase()} ${(p.score * 100).toFixed(1)}%`, x + 8, Math.max(20, y - 8));
    });
    fsModal.classList.add('open');
  });
  document.getElementById('ai-fs-close')?.addEventListener('click', () => fsModal.classList.remove('open'));

  document.getElementById('ai-run-btn')?.addEventListener('click', runAiAnalysis);
  document.getElementById('ai-confirm-btn')?.addEventListener('click', () => submitOfficerDecision('Verified'));
  document.getElementById('ai-flag-btn')?.addEventListener('click', () => submitOfficerDecision('Flagged'));

  (async () => {
    try {
      const [animals, vax] = await Promise.all([
        window.PawAPI.get('/api/animals'),
        window.PawAPI.get('/api/vaccinations')
      ]);
      registeredAnimals = animals;
      allVaccinations = vax;
    } catch (_) {}
    loadSightingsQueue();
  })();
});
