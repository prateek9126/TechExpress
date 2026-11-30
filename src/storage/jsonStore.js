const fs = require('node:fs/promises');
const path = require('node:path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', '..', 'data');
const fileQueues = new Map();

/**
 * Serializes async operations per JSON collection file to prevent race conditions.
 */
function enqueue(collection, task) {
  const prev = fileQueues.get(collection) || Promise.resolve();
  const next = prev.then(task, task);
  fileQueues.set(
    collection,
    next.catch(() => {})
  );
  return next;
}

function getFilePath(collection) {
  if (!/^[a-zA-Z0-9_-]+$/.test(collection)) {
    throw new Error(`Invalid collection name: ${collection}`);
  }
  return path.join(DATA_DIR, `${collection}.json`);
}

/**
 * Atomically writes JSON data via a temporary file + rename.
 */
async function atomicWriteJson(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${uuidv4()}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  try {
    await fs.writeFile(tmpPath, payload, 'utf8');
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    try {
      await fs.unlink(tmpPath);
    } catch (_) {
      // ignore cleanup error
    }
    throw err;
  }
}

async function readAll(collection) {
  const filePath = getFilePath(collection);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeAll(collection, records) {
  return enqueue(collection, async () => {
    const filePath = getFilePath(collection);
    await atomicWriteJson(filePath, records);
    return records;
  });
}

async function findById(collection, id) {
  const rows = await readAll(collection);
  return rows.find((r) => r.id === id) || null;
}

async function insert(collection, record) {
  return enqueue(collection, async () => {
    const filePath = getFilePath(collection);
    const rows = await readAll(collection);
    const item = { id: record.id || uuidv4(), ...record };
    rows.unshift(item);
    await atomicWriteJson(filePath, rows);
    return item;
  });
}

async function updateById(collection, id, patchOrFn) {
  return enqueue(collection, async () => {
    const filePath = getFilePath(collection);
    const rows = await readAll(collection);
    const idx = rows.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const current = rows[idx];
    const updated =
      typeof patchOrFn === 'function'
        ? patchOrFn(current)
        : { ...current, ...patchOrFn, id: current.id };
    rows[idx] = updated;
    await atomicWriteJson(filePath, rows);
    return updated;
  });
}

async function deleteById(collection, id) {
  return enqueue(collection, async () => {
    const filePath = getFilePath(collection);
    const rows = await readAll(collection);
    const next = rows.filter((r) => r.id !== id);
    if (next.length === rows.length) return false;
    await atomicWriteJson(filePath, next);
    return true;
  });
}

async function ensureSeeded(seedGenerator) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const seedData = await seedGenerator();
  for (const [collection, defaultRows] of Object.entries(seedData)) {
    await enqueue(collection, async () => {
      const filePath = getFilePath(collection);
      try {
        await fs.access(filePath);
      } catch (err) {
        if (err.code === 'ENOENT') {
          await atomicWriteJson(filePath, defaultRows);
        } else {
          throw err;
        }
      }
    });
  }
}

module.exports = {
  DATA_DIR,
  readAll,
  writeAll,
  findById,
  insert,
  updateById,
  deleteById,
  ensureSeeded
};
