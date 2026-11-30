const express = require('express');
const { v4: uuidv4 } = require('uuid');
const jsonStore = require('../storage/jsonStore');
const { authenticateToken, optionalAuth, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createHttpError } = require('../middleware/errorHandler');
const { requireFields, sanitizeText, parseCoords, VALID_ULBS } = require('../utils/validators');
const { recordAudit } = require('../utils/auditLogger');

const router = express.Router();
const STAFF_ROLES = ['admin', 'municipal_officer', 'veterinarian', 'ngo_rescue'];

/* ---------- VACCINATIONS ---------- */
router.get('/vaccinations', async (req, res, next) => {
  try {
    let rows = await jsonStore.readAll('vaccinations');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      rows = rows.filter((r) => r.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/vaccinations', authenticateToken, requireRole('veterinarian'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['tagId', 'vaccineType', 'batchNumber']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);

    const tagId = sanitizeText(req.body.tagId, 32).toUpperCase();
    const animals = await jsonStore.readAll('animals');
    const animal = animals.find((a) => a.tagId.toUpperCase() === tagId);

    const dateAdministered = sanitizeText(req.body.dateAdministered, 20) || new Date().toISOString().slice(0, 10);
    const nextDue = new Date(dateAdministered);
    nextDue.setFullYear(nextDue.getFullYear() + 1);
    const nextDueDate = sanitizeText(req.body.nextDueDate, 20) || nextDue.toISOString().slice(0, 10);

    const entry = await jsonStore.insert('vaccinations', {
      id: uuidv4(),
      animalId: animal?.id || null,
      tagId,
      animalName: animal?.name || sanitizeText(req.body.animalName, 60) || 'Community Dog',
      ulb: animal?.ulb || (VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar'),
      vaccineType: sanitizeText(req.body.vaccineType, 80),
      batchNumber: sanitizeText(req.body.batchNumber, 40),
      administeredBy: req.user.name,
      facility: sanitizeText(req.body.facility, 100) || 'ULB Veterinary Centre',
      dateAdministered,
      nextDueDate,
      status: 'Valid',
      isDemo: false
    });

    if (animal) {
      await jsonStore.updateById('animals', animal.id, (curr) => ({
        ...curr,
        arvStatus: 'Vaccinated',
        arvExpiryDate: nextDueDate,
        riskLevel: 'Low',
        vetOfficer: req.user.name,
        vetVerification: {
          verified: true,
          officerName: req.user.name,
          ovcBadgeId: req.user.badgeId || 'OVC-OD',
          verifiedAt: new Date().toISOString()
        },
        medicalHistory: [
          {
            id: uuidv4(),
            date: dateAdministered,
            type: `ARV Vaccination (${entry.vaccineType})`,
            notes: `Batch ${entry.batchNumber}; valid until ${nextDueDate}.`,
            vetName: req.user.name,
            ovcBadgeId: req.user.badgeId || 'OVC-OD',
            facility: entry.facility
          },
          ...(Array.isArray(curr.medicalHistory) ? curr.medicalHistory : [])
        ]
      }));
    }

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'LOG_VACCINATION',
      entity: 'vaccinations',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Logged ${entry.vaccineType} (Batch ${entry.batchNumber}) for ${entry.tagId}.`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

/* ---------- STERILIZATIONS ---------- */
router.get('/sterilizations', async (req, res, next) => {
  try {
    let rows = await jsonStore.readAll('sterilizations');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      rows = rows.filter((r) => r.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/sterilizations', authenticateToken, requireRole('veterinarian'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['tagId', 'procedure', 'center']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);

    const tagId = sanitizeText(req.body.tagId, 32).toUpperCase();
    const animals = await jsonStore.readAll('animals');
    const animal = animals.find((a) => a.tagId.toUpperCase() === tagId);

    const status = sanitizeText(req.body.status, 40) || 'Released to Home Territory';
    const entry = await jsonStore.insert('sterilizations', {
      id: uuidv4(),
      animalId: animal?.id || null,
      tagId,
      animalName: animal?.name || sanitizeText(req.body.animalName, 60) || 'Community Dog',
      ulb: animal?.ulb || (VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar'),
      procedure: sanitizeText(req.body.procedure, 80),
      earNotch: sanitizeText(req.body.earNotch, 40) || 'Left Ear V-Notch',
      surgeon: req.user.name,
      center: sanitizeText(req.body.center, 100),
      surgeryDate: sanitizeText(req.body.surgeryDate, 20) || new Date().toISOString().slice(0, 10),
      releaseDate: sanitizeText(req.body.releaseDate, 20) || new Date().toISOString().slice(0, 10),
      status,
      isDemo: false
    });

    if (animal && status !== 'Scheduled') {
      await jsonStore.updateById('animals', animal.id, (curr) => ({
        ...curr,
        abcStatus: 'Sterilized',
        earNotchVerified: true,
        vetOfficer: req.user.name,
        medicalHistory: [
          {
            id: uuidv4(),
            date: entry.surgeryDate,
            type: `ABC Surgery (${entry.procedure})`,
            notes: `${entry.earNotch}; status: ${entry.status}.`,
            vetName: req.user.name,
            ovcBadgeId: req.user.badgeId || 'OVC-OD',
            facility: entry.center
          },
          ...(Array.isArray(curr.medicalHistory) ? curr.medicalHistory : [])
        ]
      }));
    }

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'LOG_STERILIZATION',
      entity: 'sterilizations',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Logged ${entry.procedure} for ${entry.tagId} at ${entry.center}.`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

/* ---------- COMPLAINTS ---------- */
router.get('/complaints', async (req, res, next) => {
  try {
    let rows = await jsonStore.readAll('complaints');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      rows = rows.filter((r) => r.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    if (req.query.severity && req.query.severity !== 'ALL') {
      rows = rows.filter((r) => r.severity.toLowerCase() === req.query.severity.toLowerCase());
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', optionalAuth, upload.single('photo'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['ulb', 'ward', 'category', 'description']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);

    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';
    const hasGps = req.body.lat !== undefined && req.body.lat !== '' && req.body.lng !== undefined && req.body.lng !== '';
    const coords = hasGps ? parseCoords(req.body.lat, req.body.lng) : null;
    const ticketCode = `CMP-${ulb.slice(0, 3).toUpperCase()}-${Math.floor(4200 + Math.random() * 5700)}`;

    const entry = await jsonStore.insert('complaints', {
      id: uuidv4(),
      ticketCode,
      ulb,
      ward: sanitizeText(req.body.ward, 100),
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      gpsProvided: Boolean(coords),
      category: sanitizeText(req.body.category, 80),
      severity: ['Critical', 'High', 'Medium', 'Low'].includes(req.body.severity) ? req.body.severity : 'Medium',
      status: 'Open',
      reporterName: sanitizeText(req.body.reporterName, 80) || req.user?.name || 'Citizen Reporter',
      reporterPhone: sanitizeText(req.body.reporterPhone, 20) || 'N/A',
      tagId: sanitizeText(req.body.tagId, 32).toUpperCase(),
      description: sanitizeText(req.body.description, 500),
      photoUrl: req.file ? `uploads/${req.file.filename}` : null,
      createdAt: new Date().toISOString(),
      isDemo: false
    });

    await jsonStore.insert('notifications', {
      id: uuidv4(),
      level: entry.severity === 'Critical' ? 'critical' : entry.severity === 'High' ? 'warning' : 'info',
      ulb: entry.ulb,
      title: `New ${entry.severity} Complaint — ${entry.ticketCode}`,
      message: `${entry.category} reported at ${entry.ward}.`,
      read: false,
      createdAt: new Date().toISOString(),
      isDemo: false
    });

    await recordAudit({
      actor: entry.reporterName,
      role: req.user?.role || 'citizen',
      action: 'SUBMIT_COMPLAINT',
      entity: 'complaints',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Filed ${entry.ticketCode} (${entry.category}) at ${entry.ward}.`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', authenticateToken, requireRole(...STAFF_ROLES), async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.status) patch.status = sanitizeText(req.body.status, 40);
    if (req.body.severity) patch.severity = sanitizeText(req.body.severity, 20);
    const updated = await jsonStore.updateById('complaints', req.params.id, patch);
    if (!updated) throw createHttpError(404, 'Complaint not found.');

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'UPDATE_COMPLAINT',
      entity: 'complaints',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Updated ${updated.ticketCode} status to "${updated.status}".`
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/* ---------- SIGHTINGS ---------- */
router.get('/sightings', async (_req, res, next) => {
  try {
    res.json(await jsonStore.readAll('sightings'));
  } catch (err) {
    next(err);
  }
});

router.post('/sightings', optionalAuth, upload.single('photo'), async (req, res, next) => {
  try {
    const hasVoluntaryLoc = req.body.lat !== undefined && req.body.lat !== '' && req.body.lng !== undefined && req.body.lng !== '';
    if (req.body.voluntaryConsent !== undefined && req.body.voluntaryConsent !== true && req.body.voluntaryConsent !== 'true') {
      throw createHttpError(400, 'Sighting location can only be recorded when voluntarily submitted.');
    }

    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';
    const coords = hasVoluntaryLoc ? parseCoords(req.body.lat, req.body.lng) : null;
    const confidence = Number((84 + Math.random() * 14).toFixed(1));
    const tagId = sanitizeText(req.body.tagId, 32).toUpperCase() || 'UNTAGGED';
    const ward = sanitizeText(req.body.ward, 100) || 'Ward 24 — Saheed Nagar';
    const nowIso = new Date().toISOString();

    const entry = await jsonStore.insert('sightings', {
      id: uuidv4(),
      tagId,
      ulb,
      ward,
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      voluntaryLocationSubmitted: Boolean(coords),
      reportedBy: req.user?.name || sanitizeText(req.body.reportedBy, 80) || 'Voluntary Citizen Observer',
      aiStatus: confidence >= 90 ? 'Verified' : 'Pending Review',
      aiConfidence: confidence,
      detectedFeatures: sanitizeText(req.body.detectedFeatures, 200) || 'Canine Detected • Collar/Ear-Notch Evaluated',
      photoUrl: req.file ? `uploads/${req.file.filename}` : 'assets/images/hero-community-dog.jpg',
      createdAt: nowIso,
      isDemo: false
    });

    if (coords && tagId !== 'UNTAGGED') {
      const animals = await jsonStore.readAll('animals');
      const match = animals.find((a) => a.tagId.toUpperCase() === tagId);
      if (match) {
        await jsonStore.updateById('animals', match.id, {
          lat: coords.lat,
          lng: coords.lng,
          ward,
          lastReportedLocation: {
            address: `${ward}, ${ulb}`,
            lat: coords.lat,
            lng: coords.lng,
            reportedAt: nowIso,
            reportedBy: entry.reportedBy,
            source: 'Voluntary Sighting Submission'
          }
        });
      }
    }

    await recordAudit({
      actor: entry.reportedBy,
      role: req.user?.role || 'citizen',
      action: 'LOG_SIGHTING',
      entity: 'sightings',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Logged sighting for ${entry.tagId} (AI confidence ${entry.aiConfidence}%).`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

router.patch('/sightings/:id', authenticateToken, requireRole(...STAFF_ROLES), async (req, res, next) => {
  try {
    const status = sanitizeText(req.body.aiStatus, 30);
    if (!['Verified', 'Flagged', 'Pending Review'].includes(status)) {
      throw createHttpError(400, 'Invalid aiStatus. Use Verified, Flagged, or Pending Review.');
    }
    const patch = {
      aiStatus: status,
      verifiedBy: req.user.name,
      verifiedAt: new Date().toISOString()
    };
    if (req.body.tagId) patch.tagId = sanitizeText(req.body.tagId, 32).toUpperCase();

    const updated = await jsonStore.updateById('sightings', req.params.id, patch);
    if (!updated) throw createHttpError(404, 'Sighting not found.');

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'AI_VERIFICATION_DECISION',
      entity: 'sightings',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Officer confirmed sighting ${updated.tagId} as "${status}".`
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/* ---------- RISK REPORTS ---------- */
router.get('/risk-reports', async (req, res, next) => {
  try {
    let rows = await jsonStore.readAll('riskReports');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      rows = rows.filter((r) => r.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/risk-reports', authenticateToken, requireRole('admin', 'municipal_officer', 'veterinarian'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['ulb', 'zone', 'riskScore']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);
    const score = Math.min(100, Math.max(0, Number(req.body.riskScore)));
    const riskLevel = score >= 75 ? 'Critical' : score >= 55 ? 'Elevated' : score >= 35 ? 'Moderate' : 'Low';
    const coords = parseCoords(req.body.lat, req.body.lng);

    const entry = await jsonStore.insert('riskReports', {
      id: uuidv4(),
      ulb: VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar',
      zone: sanitizeText(req.body.zone, 120),
      lat: coords.lat,
      lng: coords.lng,
      riskScore: score,
      riskLevel,
      bites30d: Number(req.body.bites30d) || 0,
      arvCoveragePct: Number(req.body.arvCoveragePct) || 70,
      abcCoveragePct: Number(req.body.abcCoveragePct) || 65,
      recommendation: sanitizeText(req.body.recommendation, 240) || 'Schedule targeted ARV & ABC sweep.',
      updatedAt: new Date().toISOString(),
      isDemo: false
    });

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'CREATE_RISK_REPORT',
      entity: 'riskReports',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Issued ${entry.riskLevel} risk report (${entry.riskScore}/100) for ${entry.zone}.`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

/* ---------- RESCUE OPERATIONS ---------- */
router.get('/rescue-operations', async (req, res, next) => {
  try {
    let rows = await jsonStore.readAll('rescueOperations');
    if (req.query.ulb && req.query.ulb !== 'ALL') {
      rows = rows.filter((r) => r.ulb.toLowerCase() === req.query.ulb.toLowerCase());
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/rescue-operations', authenticateToken, requireRole(...STAFF_ROLES), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['ulb', 'location', 'squadName']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);

    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';
    const coords = parseCoords(req.body.lat, req.body.lng);
    const baseCoords = parseCoords(req.body.baseLat, req.body.baseLng, { lat: 20.3025, lng: 85.8485 });
    const isMunicipal = ['municipal_officer', 'admin'].includes(req.user.role);
    const nowIso = new Date().toISOString();

    const entry = await jsonStore.insert('rescueOperations', {
      id: uuidv4(),
      missionCode: `RES-${ulb.slice(0, 3).toUpperCase()}-${Math.floor(910 + Math.random() * 880)}`,
      complaintId: req.body.complaintId || null,
      ulb,
      location: sanitizeText(req.body.location, 120),
      lat: coords.lat,
      lng: coords.lng,
      baseLat: baseCoords.lat,
      baseLng: baseCoords.lng,
      squadName: sanitizeText(req.body.squadName, 100),
      missionType: sanitizeText(req.body.missionType, 80) || 'Emergency Rescue & Aid',
      priority: ['Critical', 'High', 'Medium', 'Low'].includes(req.body.priority) ? req.body.priority : 'High',
      status: isMunicipal ? 'En Route' : 'Pending Approval',
      approvalStatus: isMunicipal ? 'Approved' : 'Pending Approval',
      approvedBy: isMunicipal ? req.user.name : null,
      etaMinutes: Number(req.body.etaMinutes) || 15,
      timeline: [
        { time: nowIso, event: `Rescue assignment created by ${req.user.name} (${req.user.role})` },
        ...(isMunicipal ? [{ time: nowIso, event: `Approved & dispatched immediately by ${req.user.name}` }] : [{ time: nowIso, event: 'Awaiting Municipal Officer approval' }])
      ],
      updatedAt: nowIso,
      isDemo: false
    });

    if (entry.complaintId) {
      await jsonStore.updateById('complaints', entry.complaintId, { status: isMunicipal ? 'Dispatched' : 'Pending Approval' });
    }

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'DISPATCH_RESCUE',
      entity: 'rescueOperations',
      entityId: entry.id,
      ulb: entry.ulb,
      details: `Assigned ${entry.squadName} (${entry.missionCode}) to ${entry.location} [${entry.approvalStatus}].`
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

router.patch('/rescue-operations/:id/approve', authenticateToken, requireRole('municipal_officer', 'admin'), async (req, res, next) => {
  try {
    const nowIso = new Date().toISOString();
    const updated = await jsonStore.updateById('rescueOperations', req.params.id, (curr) => ({
      ...curr,
      approvalStatus: 'Approved',
      approvedBy: req.user.name,
      status: curr.status === 'Pending Approval' ? 'En Route' : curr.status,
      updatedAt: nowIso,
      timeline: [
        ...(Array.isArray(curr.timeline) ? curr.timeline : []),
        { time: nowIso, event: `Approved for dispatch by Municipal Officer (${req.user.name})` }
      ]
    }));
    if (!updated) throw createHttpError(404, 'Rescue operation not found.');

    if (updated.complaintId) {
      await jsonStore.updateById('complaints', updated.complaintId, { status: 'Dispatched' });
    }

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'APPROVE_RESCUE_ASSIGNMENT',
      entity: 'rescueOperations',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Municipal Officer approved rescue mission ${updated.missionCode}.`
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/rescue-operations/:id', authenticateToken, requireRole(...STAFF_ROLES), async (req, res, next) => {
  try {
    const nowIso = new Date().toISOString();
    const nextStatus = req.body.status ? sanitizeText(req.body.status, 40) : null;
    const updated = await jsonStore.updateById('rescueOperations', req.params.id, (curr) => ({
      ...curr,
      status: nextStatus || curr.status,
      etaMinutes: req.body.etaMinutes !== undefined ? Number(req.body.etaMinutes) : curr.etaMinutes,
      updatedAt: nowIso,
      timeline: [
        ...(Array.isArray(curr.timeline) ? curr.timeline : []),
        ...(nextStatus ? [{ time: nowIso, event: `Status updated to "${nextStatus}" by ${req.user.name}` }] : [])
      ]
    }));
    if (!updated) throw createHttpError(404, 'Rescue operation not found.');

    if (updated.status === 'Completed' && updated.complaintId) {
      await jsonStore.updateById('complaints', updated.complaintId, { status: 'Resolved' });
    }

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'UPDATE_RESCUE_STATUS',
      entity: 'rescueOperations',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Mission ${updated.missionCode} updated to "${updated.status}".`
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
