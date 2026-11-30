const express = require('express');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const jsonStore = require('../storage/jsonStore');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createHttpError } = require('../middleware/errorHandler');
const { requireFields, sanitizeText, parseCoords, VALID_ULBS } = require('../utils/validators');
const { recordAudit } = require('../utils/auditLogger');

const router = express.Router();

const ULB_CODE_MAP = {
  Bhubaneswar: 'BMC',
  Cuttack: 'CMC',
  Puri: 'PURI',
  Sambalpur: 'SMC',
  Rourkela: 'RMC'
};

function isUpcomingVaccination(animal) {
  if (animal.arvStatus === 'Due Soon') return true;
  if (!animal.arvExpiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(animal.arvExpiryDate)) return false;
  const exp = new Date(animal.arvExpiryDate);
  const diffDays = (exp.getTime() - Date.now()) / 86400000;
  return diffDays >= -7 && diffDays <= 45;
}

function generateNextTagId(animals, ulb) {
  const code = ULB_CODE_MAP[ulb] || 'OD';
  let maxSeq = 0;
  for (const a of animals) {
    const m = String(a.tagId || '').match(/-(\d+)$/);
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
    if (Array.isArray(a.replacedTags)) {
      for (const rt of a.replacedTags) {
        const rm = String(rt.oldTagId || '').match(/-(\d+)$/);
        if (rm) maxSeq = Math.max(maxSeq, Number(rm[1]));
      }
    }
  }
  return `OD-${code}-${String(maxSeq + 1).padStart(5, '0')}`;
}

function buildPassportUrl(req, tagId) {
  const host = req.get('host') || 'localhost:3000';
  return `${req.protocol}://${host}/passport.html?tag=${encodeURIComponent(tagId)}`;
}

async function generateQrDataUrl(passportUrl) {
  return QRCode.toDataURL(passportUrl, {
    width: 240,
    margin: 1,
    color: { dark: '#0f2942', light: '#ffffff' }
  });
}

function findAnimalByIdOrTag(animals, key) {
  const upper = key.toUpperCase();
  const direct = animals.find((a) => a.id === key || String(a.tagId).toUpperCase() === upper);
  if (direct) return { animal: direct, replacedFrom: null };

  for (const a of animals) {
    if (Array.isArray(a.replacedTags) && a.replacedTags.some((rt) => String(rt.oldTagId).toUpperCase() === upper)) {
      return { animal: a, replacedFrom: upper };
    }
  }
  return { animal: null, replacedFrom: null };
}

router.get('/stats', async (_req, res, next) => {
  try {
    const animals = await jsonStore.readAll('animals');
    const total = animals.length;
    const vaccinated = animals.filter((a) => a.arvStatus === 'Vaccinated').length;
    const unvaccinated = animals.filter((a) => a.arvStatus === 'Unvaccinated').length;
    const sterilized = animals.filter((a) => a.abcStatus === 'Sterilized').length;
    const upcomingVaccinations = animals.filter(isUpcomingVaccination).length;

    res.json({ total, vaccinated, unvaccinated, sterilized, upcomingVaccinations });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    let animals = await jsonStore.readAll('animals');
    const { ulb, ward, abcStatus, arvStatus, q } = req.query;

    if (ulb && ulb !== 'ALL') {
      animals = animals.filter((a) => a.ulb.toLowerCase() === ulb.toLowerCase());
    }
    if (ward && ward !== 'ALL') {
      animals = animals.filter((a) => a.ward.toLowerCase().includes(ward.toLowerCase()));
    }
    if (abcStatus && abcStatus !== 'ALL') {
      animals = animals.filter((a) => a.abcStatus.toLowerCase() === abcStatus.toLowerCase());
    }
    if (arvStatus && arvStatus !== 'ALL') {
      if (arvStatus === 'Upcoming') {
        animals = animals.filter(isUpcomingVaccination);
      } else {
        animals = animals.filter((a) => a.arvStatus.toLowerCase() === arvStatus.toLowerCase());
      }
    }
    if (q) {
      const needle = q.trim().toLowerCase();
      animals = animals.filter(
        (a) =>
          a.tagId.toLowerCase().includes(needle) ||
          a.name.toLowerCase().includes(needle) ||
          a.ward.toLowerCase().includes(needle) ||
          (a.species || '').toLowerCase().includes(needle) ||
          (a.breed || '').toLowerCase().includes(needle) ||
          (a.microchipId || '').toLowerCase().includes(needle)
      );
    }

    res.json(animals);
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrTag/qr.png', async (req, res, next) => {
  try {
    const animals = await jsonStore.readAll('animals');
    const { animal } = findAnimalByIdOrTag(animals, req.params.idOrTag.trim());
    if (!animal) throw createHttpError(404, 'Animal not found.');

    const passportUrl = buildPassportUrl(req, animal.tagId);
    const pngBuffer = await QRCode.toBuffer(passportUrl, {
      type: 'png',
      width: 360,
      margin: 2,
      color: { dark: '#0f2942', light: '#ffffff' }
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${animal.tagId}-qr.png"`);
    res.send(pngBuffer);
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrTag', async (req, res, next) => {
  try {
    const key = req.params.idOrTag.trim();
    const animals = await jsonStore.readAll('animals');
    const { animal, replacedFrom } = findAnimalByIdOrTag(animals, key);
    if (!animal) {
      throw createHttpError(404, `Animal with ID or Tag "${key}" not found.`);
    }

    const [vaccinations, sterilizations, sightings] = await Promise.all([
      jsonStore.readAll('vaccinations'),
      jsonStore.readAll('sterilizations'),
      jsonStore.readAll('sightings')
    ]);

    const passportUrl = buildPassportUrl(req, animal.tagId);
    const qrDataUrl = await generateQrDataUrl(passportUrl);

    res.json({
      animal,
      passportUrl,
      qrDataUrl,
      replacedFrom,
      vaccinations: vaccinations.filter((v) => v.animalId === animal.id || v.tagId === animal.tagId),
      sterilizations: sterilizations.filter((s) => s.animalId === animal.id || s.tagId === animal.tagId),
      sightings: sightings.filter((sg) => sg.tagId === animal.tagId)
    });
  } catch (err) {
    next(err);
  }
});

/* Strictly authorized veterinary officers only */
router.post('/', authenticateToken, requireRole('veterinarian'), upload.single('photo'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['name', 'ulb', 'ward']);
    if (missing.length) {
      throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);
    }

    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';
    const animals = await jsonStore.readAll('animals');
    const tagId = sanitizeText(req.body.tagId, 32).toUpperCase() || generateNextTagId(animals, ulb);

    if (animals.some((a) => a.tagId.toUpperCase() === tagId)) {
      throw createHttpError(409, `Tag ID "${tagId}" already exists.`);
    }

    const hasVoluntaryCoords = req.body.lat !== undefined && req.body.lat !== '' && req.body.lng !== undefined && req.body.lng !== '';
    const coords = hasVoluntaryCoords ? parseCoords(req.body.lat, req.body.lng) : parseCoords(null, null);
    const photoUrl = req.file ? `uploads/${req.file.filename}` : 'assets/images/passport-dog-1.jpg';
    const nowIso = new Date().toISOString();

    const record = await jsonStore.insert('animals', {
      id: uuidv4(),
      tagId,
      name: sanitizeText(req.body.name, 80),
      species: sanitizeText(req.body.species, 40) || 'Canine',
      breed: sanitizeText(req.body.breed, 60) || 'Indian Pariah',
      gender: sanitizeText(req.body.gender, 20) || 'Male',
      approxAge: sanitizeText(req.body.approxAge, 30) || '2 Years',
      coatColor: sanitizeText(req.body.coatColor, 50) || 'Brown',
      ulb,
      ward: sanitizeText(req.body.ward, 100),
      lat: coords.lat,
      lng: coords.lng,
      lastReportedLocation: {
        address: `${sanitizeText(req.body.ward, 100)}, ${ulb}`,
        lat: coords.lat,
        lng: coords.lng,
        reportedAt: nowIso,
        reportedBy: req.user.name,
        source: hasVoluntaryCoords ? 'Voluntary Intake Location' : 'Clinic Registration Ward'
      },
      photoUrl,
      abcStatus: ['Sterilized', 'Pending'].includes(req.body.abcStatus) ? req.body.abcStatus : 'Pending',
      earNotchVerified: req.body.earNotchVerified === true || req.body.earNotchVerified === 'true',
      arvStatus: ['Vaccinated', 'Unvaccinated', 'Due Soon'].includes(req.body.arvStatus) ? req.body.arvStatus : 'Vaccinated',
      arvExpiryDate: sanitizeText(req.body.arvExpiryDate, 20) || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      microchipId: sanitizeText(req.body.microchipId, 40) || `IND-OD-${Math.floor(900000000 + Math.random() * 99999999)}`,
      riskLevel: sanitizeText(req.body.riskLevel, 20) || 'Low',
      aiVerificationStatus: 'Verified',
      aiConfidence: 95.0,
      vetVerification: {
        verified: true,
        officerName: req.user.name,
        ovcBadgeId: req.user.badgeId || 'OVC-OD-VERIFIED',
        verifiedAt: nowIso
      },
      caretakerNgo: sanitizeText(req.body.caretakerNgo, 80) || `${ulb} Partner NGO`,
      vetOfficer: req.user.name,
      replacedTags: [],
      medicalHistory: [
        {
          id: uuidv4(),
          date: nowIso.slice(0, 10),
          type: 'Initial Veterinary Registration & Tagging',
          notes: sanitizeText(req.body.initialNotes, 300) || `Registered by authorized vet officer with QR Tag ${tagId}.`,
          vetName: req.user.name,
          ovcBadgeId: req.user.badgeId || 'OVC-OD',
          facility: `${ulb} Municipal Veterinary Unit`
        }
      ],
      createdAt: nowIso,
      isDemo: false
    });

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'REGISTER_ANIMAL_QR',
      entity: 'animals',
      entityId: record.id,
      ulb: record.ulb,
      details: `Veterinarian registered ${record.tagId} (${record.name}) in ${record.ward}.`
    });

    const passportUrl = buildPassportUrl(req, record.tagId);
    const qrDataUrl = await generateQrDataUrl(passportUrl);
    res.status(201).json({ animal: record, passportUrl, qrDataUrl });
  } catch (err) {
    next(err);
  }
});

/* Only authorized veterinarians can update medical records */
router.post('/:id/medical-records', authenticateToken, requireRole('veterinarian'), async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['type', 'notes']);
    if (missing.length) throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);

    const existing = await jsonStore.findById('animals', req.params.id);
    if (!existing) throw createHttpError(404, 'Animal not found.');

    const entry = {
      id: uuidv4(),
      date: sanitizeText(req.body.date, 20) || new Date().toISOString().slice(0, 10),
      type: sanitizeText(req.body.type, 100),
      notes: sanitizeText(req.body.notes, 400),
      vetName: req.user.name,
      ovcBadgeId: req.user.badgeId || 'OVC-OD',
      facility: sanitizeText(req.body.facility, 100) || `${existing.ulb} Veterinary Clinic`
    };

    const updated = await jsonStore.updateById('animals', existing.id, (curr) => ({
      ...curr,
      abcStatus: req.body.abcStatus || curr.abcStatus,
      earNotchVerified: req.body.earNotchVerified !== undefined ? Boolean(req.body.earNotchVerified) : curr.earNotchVerified,
      arvStatus: req.body.arvStatus || curr.arvStatus,
      arvExpiryDate: req.body.arvExpiryDate || curr.arvExpiryDate,
      vetOfficer: req.user.name,
      vetVerification: {
        verified: true,
        officerName: req.user.name,
        ovcBadgeId: req.user.badgeId || 'OVC-OD',
        verifiedAt: new Date().toISOString()
      },
      medicalHistory: [entry, ...(Array.isArray(curr.medicalHistory) ? curr.medicalHistory : [])]
    }));

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'UPDATE_MEDICAL_RECORD',
      entity: 'animals',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Added clinical record "${entry.type}" to ${updated.tagId}.`
    });

    res.status(201).json({ animal: updated, record: entry });
  } catch (err) {
    next(err);
  }
});

/* Replace lost or damaged QR collar tag */
router.post('/:id/replace-qr', authenticateToken, requireRole('veterinarian'), async (req, res, next) => {
  try {
    const animals = await jsonStore.readAll('animals');
    const target = animals.find((a) => a.id === req.params.id || a.tagId.toUpperCase() === req.params.id.toUpperCase());
    if (!target) throw createHttpError(404, 'Animal not found.');

    const reason = sanitizeText(req.body.reason, 40) || 'Lost / Damaged Collar';
    const newTagId = generateNextTagId(animals, target.ulb);
    const oldTagId = target.tagId;
    const nowIso = new Date().toISOString();

    const updated = await jsonStore.updateById('animals', target.id, (curr) => ({
      ...curr,
      tagId: newTagId,
      replacedTags: [
        { oldTagId, newTagId, reason, replacedBy: req.user.name, replacedAt: nowIso },
        ...(Array.isArray(curr.replacedTags) ? curr.replacedTags : [])
      ],
      medicalHistory: [
        {
          id: uuidv4(),
          date: nowIso.slice(0, 10),
          type: 'QR Collar Tag Replacement',
          notes: `Replaced ${oldTagId} with ${newTagId} (Reason: ${reason}).`,
          vetName: req.user.name,
          ovcBadgeId: req.user.badgeId || 'OVC-OD',
          facility: `${curr.ulb} Municipal Veterinary Unit`
        },
        ...(Array.isArray(curr.medicalHistory) ? curr.medicalHistory : [])
      ]
    }));

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'REPLACE_QR_TAG',
      entity: 'animals',
      entityId: updated.id,
      ulb: updated.ulb,
      details: `Replaced lost/damaged QR tag ${oldTagId} -> ${newTagId} (${reason}).`
    });

    const passportUrl = buildPassportUrl(req, newTagId);
    const qrDataUrl = await generateQrDataUrl(passportUrl);
    res.json({ animal: updated, oldTagId, newTagId, passportUrl, qrDataUrl });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticateToken, requireRole('admin', 'municipal_officer', 'veterinarian'), async (req, res, next) => {
  try {
    const existing = await jsonStore.findById('animals', req.params.id);
    if (!existing) throw createHttpError(404, 'Animal not found.');
    await jsonStore.deleteById('animals', req.params.id);

    await recordAudit({
      actor: req.user.name,
      role: req.user.role,
      action: 'DELETE_ANIMAL',
      entity: 'animals',
      entityId: existing.id,
      ulb: existing.ulb,
      details: `Removed animal record ${existing.tagId} (${existing.name}).`
    });

    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
