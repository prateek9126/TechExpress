const express = require('express');
const jsonStore = require('../storage/jsonStore');

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const [animals, complaints, rescueOperations, wards] = await Promise.all([
      jsonStore.readAll('animals'),
      jsonStore.readAll('complaints'),
      jsonStore.readAll('rescueOperations'),
      jsonStore.readAll('wards')
    ]);

    res.json({
      status: 'ONLINE',
      service: 'PawRakshak AI Command Center API',
      storage: 'Local JSON Files (fs/promises atomic)',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      counts: {
        animals: animals.length,
        complaints: complaints.length,
        rescueOperations: rescueOperations.length,
        wards: wards.length
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
