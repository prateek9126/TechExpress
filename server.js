const path = require('node:path');
const express = require('express');
const cors = require('cors');

const jsonStore = require('./src/storage/jsonStore');
const { UPLOAD_DIR } = require('./src/middleware/upload');
const { generateSeedData } = require('./src/utils/seedData');
const { notFoundHandler, errorHandler } = require('./src/middleware/errorHandler');

const healthRoutes = require('./src/routes/health.routes');
const authRoutes = require('./src/routes/auth.routes');
const animalsRoutes = require('./src/routes/animals.routes');
const operationsRoutes = require('./src/routes/operations.routes');
const adminRoutes = require('./src/routes/admin.routes');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/qr-scanner.html', (_req, res) => res.redirect(301, '/passport.html'));
app.get('/heatmap.html', (_req, res) => res.redirect(301, '/gis-surveillance.html'));
app.get('/municipal-dashboard.html', (_req, res) => res.redirect(301, '/index.html'));
app.get('/vet-dashboard.html', (_req, res) => res.redirect(301, '/vaccination.html'));
app.get('/ngo-dashboard.html', (_req, res) => res.redirect(301, '/rescue.html'));

app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/animals', animalsRoutes);
app.use('/api', operationsRoutes);
app.use('/api', adminRoutes);

app.use('/api', notFoundHandler);

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(errorHandler);

async function bootstrap() {
  await jsonStore.ensureSeeded(generateSeedData);
  app.listen(PORT, () => {
    console.log(`PawRakshak AI Command Center running at http://localhost:${PORT}`);
    console.log(`JSON data directory: ${jsonStore.DATA_DIR}`);
  });
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error('Failed to start PawRakshak AI server:', err);
    process.exit(1);
  });
}

module.exports = { app, bootstrap };
