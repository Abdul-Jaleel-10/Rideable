const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const Payment = require('../models/Payment');

function readJsonFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn(`Skipping invalid JSON seed file ${filePath}:`, err.message);
    return [];
  }
}

/**
 * Normalize legacy dot-notation keys produced by the previous JSON file storage.
 */
function normalizeDottedFields(item) {
  const copy = { ...item };
  for (const [key, value] of Object.entries(item)) {
    if (!key.includes('.')) continue;
    const parts = key.split('.');
    let cur = copy;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i];
      if (!cur[part] || typeof cur[part] !== 'object') {
        cur[part] = {};
      }
      cur = cur[part];
    }
    cur[parts[parts.length - 1]] = value;
    delete copy[key];
  }
  return copy;
}

async function seedCollectionIfEmpty(Model, filePath, label) {
  const existingCount = await Model.estimatedDocumentCount();
  if (existingCount > 0) return;

  const rows = readJsonFile(filePath).map(normalizeDottedFields);
  if (rows.length === 0) return;

  await Model.insertMany(rows, { ordered: false }).catch((err) => {
    // Ignore duplicate key errors if partially seeded earlier
    if (err.code !== 11000) {
      throw err;
    }
  });
  console.log(`Seeded ${rows.length} ${label} into MongoDB`);
}

async function seedFromJsonIfEmpty() {
  const dataDir = path.resolve(process.cwd(), process.env.DATA_DIR || './data');
  await seedCollectionIfEmpty(User, path.join(dataDir, 'users.json'), 'users');
  await seedCollectionIfEmpty(Driver, path.join(dataDir, 'drivers.json'), 'drivers');
  await seedCollectionIfEmpty(Ride, path.join(dataDir, 'rides.json'), 'rides');
  await seedCollectionIfEmpty(Payment, path.join(dataDir, 'payments.json'), 'payments');
}

module.exports = { seedFromJsonIfEmpty };

