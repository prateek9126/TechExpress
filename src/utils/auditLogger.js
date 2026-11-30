const { v4: uuidv4 } = require('uuid');
const jsonStore = require('../storage/jsonStore');

const MODULE_MAP = {
  users: 'Authentication',
  animals: 'Animal Registry & QR',
  vaccinations: 'Vaccination Ledger',
  sterilizations: 'Sterilization (ABC)',
  complaints: 'Citizen Reporting',
  sightings: 'AI Verification',
  riskReports: 'Zoonotic Risk',
  rescueOperations: 'Rescue Operations',
  wards: 'Campaign Planning',
  notifications: 'Alert Monitor',
  system: 'System Core'
};

async function recordAudit({
  actor = 'System',
  role = 'system',
  action,
  entity,
  entityId = null,
  targetCode = null,
  status = 'SUCCESS',
  ulb = 'Bhubaneswar',
  details = ''
}) {
  try {
    await jsonStore.insert('auditLogs', {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      actor,
      role,
      action,
      entity,
      module: MODULE_MAP[entity] || entity,
      entityId,
      targetCode: targetCode || entityId || '—',
      status,
      ulb,
      details
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}

module.exports = { recordAudit, MODULE_MAP };
