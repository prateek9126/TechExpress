const express = require('express');
const { v4: uuidv4 } = require('uuid');
const jsonStore = require('../storage/jsonStore');
const { optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createHttpError } = require('../middleware/errorHandler');
const { sanitizeText, parseCoords, VALID_ULBS } = require('../utils/validators');
const { recordAudit } = require('../utils/auditLogger');
const { computeWardRiskAnalysis } = require('../utils/riskModel');
const { buildPopulationForecast } = require('../utils/forecastModel');

const router = express.Router();

router.get('/wards', async (req, res, next) => {
  try {
    let wards = await jsonStore.readAll('wards');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      wards = wards.filter((w) => w.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    res.json(wards);
  } catch (err) {
    next(err);
  }
});

router.post('/wards/:id/campaigns', optionalAuth, async (req, res, next) => {
  try {
    const campaignType = sanitizeText(req.body.campaignType, 60) || 'Combined ARV + ABC Drive';
    const targetDoses = Number(req.body.targetDoses) || 150;
    const scheduledDate = sanitizeText(req.body.scheduledDate, 20) || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

    const updated = await jsonStore.updateById('wards', req.params.id, (curr) => ({
      ...curr,
      campaigns: [
        {
          id: uuidv4(),
          campaignType,
          targetDoses,
          scheduledDate,
          plannedBy: req.user?.name || 'Command Planner',
          createdAt: new Date().toISOString()
        },
        ...(Array.isArray(curr.campaigns) ? curr.campaigns : [])
      ]
    }));
    if (!updated) throw createHttpError(404, 'Ward not found.');

    await recordAudit({
      actor: req.user?.name || 'Command Planner',
      role: req.user?.role || 'municipal_officer',
      action: 'SCHEDULE_WARD_CAMPAIGN',
      entity: 'wards',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Scheduled ${campaignType} (${targetDoses} doses) for ${updated.name} on ${scheduledDate}.`
    });

    res.status(201).json(updated);
  } catch (err) {
    next(err);
  }
});

router.get('/gis/resources', (_req, res) => {
  res.json({
    vetCentres: [
      { id: 'VET-BMC-1', name: 'BMC Veterinary Polyclinic & ABC Centre, Saheed Nagar', ulb: 'Bhubaneswar', lat: 20.2902, lng: 85.8470, contact: '0674-2541962', capacity: '40 OT / Day', isDemo: true },
      { id: 'VET-BMC-2', name: 'State Veterinary Dispensary, Unit 4', ulb: 'Bhubaneswar', lat: 20.2818, lng: 85.8312, contact: '0674-2501962', capacity: 'Cold-Chain ARV Hub', isDemo: true },
      { id: 'VET-CMC-1', name: 'CMC Pratap Nagari ABC & Vet Clinic', ulb: 'Cuttack', lat: 20.4495, lng: 85.8825, contact: '0671-2301962', capacity: '30 OT / Day', isDemo: true },
      { id: 'VET-PURI-1', name: 'Puri District Veterinary Hospital', ulb: 'Puri', lat: 19.8085, lng: 85.8220, contact: '06752-221962', capacity: '20 OT / Day', isDemo: true },
      { id: 'VET-SMC-1', name: 'Sambalpur Veterinary Polyclinic', ulb: 'Sambalpur', lat: 21.4695, lng: 83.9790, contact: '0663-2401962', capacity: '20 OT / Day', isDemo: true },
      { id: 'VET-RMC-1', name: 'Rourkela Sector 19 Municipal Vet Unit', ulb: 'Rourkela', lat: 22.2560, lng: 84.8610, contact: '0661-2641962', capacity: '20 OT / Day', isDemo: true }
    ],
    rescueTeams: [
      { id: 'SQ-BMC-1', name: 'Pawsitive Rescue Van OD-02-PR-11', ulb: 'Bhubaneswar', lat: 20.3025, lng: 85.8485, status: 'Available / Patrolling', crew: 3, isDemo: true },
      { id: 'SQ-BMC-2', name: 'BMC Rapid Vet Squad 03', ulb: 'Bhubaneswar', lat: 20.2890, lng: 85.8290, status: 'Standby (Unit 4)', crew: 2, isDemo: true },
      { id: 'SQ-CMC-1', name: 'CMC Zoonotic Isolation Squad 02', ulb: 'Cuttack', lat: 20.4610, lng: 85.8820, status: 'Active (Badambadi)', crew: 3, isDemo: true },
      { id: 'SQ-PURI-1', name: 'Shreekhetra Mobile Unit 1', ulb: 'Puri', lat: 19.8090, lng: 85.8250, status: 'Available', crew: 2, isDemo: true },
      { id: 'SQ-SMC-1', name: 'Hirakud Rescue Van 01', ulb: 'Sambalpur', lat: 21.4640, lng: 83.9840, status: 'Available', crew: 2, isDemo: true },
      { id: 'SQ-RMC-1', name: 'Steel City Catching Squad A', ulb: 'Rourkela', lat: 22.2500, lng: 84.8680, status: 'Available', crew: 3, isDemo: true }
    ]
  });
});

router.get('/notifications', async (_req, res, next) => {
  try {
    res.json(await jsonStore.readAll('notifications'));
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', optionalAuth, async (req, res, next) => {
  try {
    const updated = await jsonStore.updateById('notifications', req.params.id, { read: true });
    if (!updated) throw createHttpError(404, 'Notification not found.');
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req, res, next) => {
  try {
    let logs = await jsonStore.readAll('auditLogs');
    const { ulb, role, module: mod, q, from, to } = req.query;

    if (ulb && ulb !== 'ALL') {
      logs = logs.filter((l) => (l.ulb || '').toLowerCase() === ulb.toLowerCase());
    }
    if (role && role !== 'ALL') {
      logs = logs.filter((l) => (l.role || '').toLowerCase() === role.toLowerCase());
    }
    if (mod && mod !== 'ALL') {
      logs = logs.filter((l) => (l.module || l.entity || '').toLowerCase().includes(mod.toLowerCase()));
    }
    if (from) {
      const fromTs = new Date(from).getTime();
      if (!Number.isNaN(fromTs)) logs = logs.filter((l) => new Date(l.timestamp).getTime() >= fromTs);
    }
    if (to) {
      const toTs = new Date(to + 'T23:59:59.999Z').getTime();
      if (!Number.isNaN(toTs)) logs = logs.filter((l) => new Date(l.timestamp).getTime() <= toTs);
    }
    if (q) {
      const needle = q.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          (l.actor || '').toLowerCase().includes(needle) ||
          (l.action || '').toLowerCase().includes(needle) ||
          (l.targetCode || l.entityId || '').toLowerCase().includes(needle) ||
          (l.details || '').toLowerCase().includes(needle) ||
          (l.module || l.entity || '').toLowerCase().includes(needle)
      );
    }
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (req, res, next) => {
  try {
    const [wards, animals, vaccinations, sterilizations, complaints, sightings, riskReports, rescueOperations] = await Promise.all([
      jsonStore.readAll('wards'),
      jsonStore.readAll('animals'),
      jsonStore.readAll('vaccinations'),
      jsonStore.readAll('sterilizations'),
      jsonStore.readAll('complaints'),
      jsonStore.readAll('sightings'),
      jsonStore.readAll('riskReports'),
      jsonStore.readAll('rescueOperations')
    ]);

    const ulbFilter = req.query.ulb && req.query.ulb !== 'ALL' ? req.query.ulb : null;
    const filteredWards = ulbFilter ? wards.filter((w) => w.ulb === ulbFilter) : wards;
    const filteredAnimals = ulbFilter ? animals.filter((a) => a.ulb === ulbFilter) : animals;
    const filteredComplaints = ulbFilter ? complaints.filter((c) => c.ulb === ulbFilter) : complaints;

    const totalEstimated = filteredWards.reduce((s, w) => s + w.estimatedStrays, 0);
    const totalSterilized = filteredWards.reduce((s, w) => s + w.sterilized, 0);
    const totalVaccinated = filteredWards.reduce((s, w) => s + w.vaccinated, 0);

    const byUlbMap = new Map();
    for (const w of wards) {
      if (!byUlbMap.has(w.ulb)) {
        byUlbMap.set(w.ulb, { ulb: w.ulb, estimatedStrays: 0, sterilized: 0, vaccinated: 0, wardCount: 0, avgRisk: 0 });
      }
      const agg = byUlbMap.get(w.ulb);
      agg.estimatedStrays += w.estimatedStrays;
      agg.sterilized += w.sterilized;
      agg.vaccinated += w.vaccinated;
      agg.wardCount += 1;
      agg.avgRisk += w.riskScore;
    }
    const ulbBreakdown = Array.from(byUlbMap.values()).map((u) => ({
      ...u,
      avgRisk: Math.round(u.avgRisk / Math.max(1, u.wardCount))
    }));

    const wardRiskAnalysis = computeWardRiskAnalysis({
      wards: filteredWards,
      complaints,
      riskReports,
      animals
    }).sort((a, b) => b.totalScore - a.totalScore);

    const populationForecast = buildPopulationForecast({ wards: filteredWards });

    const vaccinatedAnimalsCount = filteredAnimals.filter((a) => a.arvStatus === 'Vaccinated').length;
    const unvaccinatedAnimalsCount = filteredAnimals.filter((a) => a.arvStatus === 'Unvaccinated' || a.arvStatus === 'Unknown').length;
    const sterilizedAnimalsCount = filteredAnimals.filter((a) => a.abcStatus === 'Sterilized').length;
    const upcomingVaxAnimals = filteredAnimals.filter((a) => {
      if (a.arvStatus === 'Due Soon') return true;
      if (!a.arvExpiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(a.arvExpiryDate)) return false;
      const diff = (new Date(a.arvExpiryDate).getTime() - Date.now()) / 86400000;
      return diff >= -7 && diff <= 45;
    });

    res.json({
      summary: {
        totalEstimatedStrays: totalEstimated,
        totalSterilized,
        totalVaccinated,
        abcCoveragePct: totalEstimated ? Number(((totalSterilized / totalEstimated) * 100).toFixed(1)) : 0,
        arvCoveragePct: totalEstimated ? Number(((totalVaccinated / totalEstimated) * 100).toFixed(1)) : 0,
        registeredPassports: filteredAnimals.length,
        vaccinatedAnimals: vaccinatedAnimalsCount,
        unvaccinatedAnimals: unvaccinatedAnimalsCount,
        sterilizedAnimals: sterilizedAnimalsCount,
        upcomingVaccinations: upcomingVaxAnimals.length,
        loggedVaccinations: vaccinations.length,
        loggedSterilizations: sterilizations.length,
        openComplaints: filteredComplaints.filter((c) => c.status !== 'Resolved').length,
        resolvedComplaints: filteredComplaints.filter((c) => c.status === 'Resolved').length,
        activeRescues: rescueOperations.filter((r) => r.status !== 'Completed').length,
        availableRescueTeams: 6 - rescueOperations.filter((r) => r.status === 'En Route' || r.status === 'On Site').length,
        highRiskWards: wardRiskAnalysis.filter((w) => w.classification === 'High').length,
        criticalRiskZones: wardRiskAnalysis.filter((w) => w.classification === 'High').length,
        recentAiVerifications: sightings.length
      },
      ulbBreakdown,
      wardRiskAnalysis,
      populationForecast,
      upcomingVaccinationList: upcomingVaxAnimals.slice(0, 6),
      recentSightings: sightings.slice(0, 6),
      riskFormula: {
        weights: {
          biteReports: 0.25,
          suspectedDiseaseIncidents: 0.25,
          vaccinationGap: 0.25,
          strayDensity: 0.15,
          recentIncidentFrequency: 0.10
        },
        thresholds: { low: '0-39', moderate: '40-64', high: '65-100' }
      },
      monthlySeries: {
        months: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
        sterilizations: [1820, 2110, 2340, 2580, 2890, 3140],
        vaccinations: [2410, 2790, 3120, 3490, 3810, 4180],
        biteIncidents: [94, 88, 79, 71, 63, 56]
      }
    });
  } catch (err) {
    next(err);
  }
});

/* Stores real TensorFlow.js COCO-SSD & similarity findings (no fabricated scores) */
router.post('/ai-verify', optionalAuth, upload.single('image'), async (req, res, next) => {
  try {
    const tagId = sanitizeText(req.body.tagId, 32).toUpperCase() || 'UNMATCHED';
    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';
    const coords = parseCoords(req.body.lat, req.body.lng);

    const parsedConfidence = req.body.detectionConfidence !== undefined && req.body.detectionConfidence !== ''
      ? Number(req.body.detectionConfidence)
      : null;
    const parsedSimilarity = req.body.similarityScore !== undefined && req.body.similarityScore !== ''
      ? Number(req.body.similarityScore)
      : null;
    const animalCount = Number(req.body.animalCount) || 0;
    const detectedSpecies = sanitizeText(req.body.detectedSpecies, 60) || 'None Detected';
    const visibleTraits = sanitizeText(req.body.visibleCharacteristics, 220) || 'Pending visual inspection';
    const aiStatus = ['Verified', 'Flagged', 'Pending Review'].includes(req.body.aiStatus)
      ? req.body.aiStatus
      : 'Pending Review';

    const sighting = await jsonStore.insert('sightings', {
      id: uuidv4(),
      tagId,
      ulb,
      ward: sanitizeText(req.body.ward, 100) || 'Ward 24 — Saheed Nagar',
      lat: coords.lat,
      lng: coords.lng,
      reportedBy: req.user?.name || 'AI Verification Officer',
      aiStatus,
      isExperimentalAi: true,
      modelUsed: sanitizeText(req.body.modelUsed, 80) || 'TensorFlow.js COCO-SSD',
      detectedSpecies,
      animalCount,
      aiConfidence: parsedConfidence,
      similarityScore: parsedSimilarity,
      detectedFeatures: visibleTraits,
      photoUrl: req.file ? `uploads/${req.file.filename}` : (sanitizeText(req.body.existingPhotoUrl, 160) || 'assets/images/passport-dog-1.jpg'),
      createdAt: new Date().toISOString(),
      isDemo: false
    });

    await recordAudit({
      actor: req.user?.name || 'AI Verification Console',
      role: req.user?.role || 'system',
      action: 'AI_VERIFICATION_LOGGED',
      entity: 'sightings',
      entityId: sighting.id,
      ulb,
      details: `Logged TensorFlow.js verification (${detectedSpecies}, count=${animalCount}, match=${tagId}, status=${aiStatus}).`
    });

    res.status(201).json({ sighting });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
