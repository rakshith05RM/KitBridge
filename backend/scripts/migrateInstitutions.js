// One-off, idempotent migration: backfill User.institutionId from the
// existing free-text User.institution strings.
//
//   node backend/scripts/migrateInstitutions.js
//
// Safe to run repeatedly and safe on an empty database. It never deletes
// users or institutions. The legacy string field is left untouched so the
// migration can be re-run and verified before new code relies solely on
// the reference.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Institution = require('../models/Institution');

const run = async () => {
  await connectDB();

  const institutionsBefore = await Institution.countDocuments();
  const distinctNames = await User.distinct('institution');
  const names = distinctNames
    .map((name) => (typeof name === 'string' ? name.trim() : ''))
    .filter(Boolean);

  console.log(`Distinct legacy institution names found: ${names.length}`);

  const institutionByName = new Map();
  for (const name of names) {
    const institution = await Institution.findOrCreateByName(name);
    institutionByName.set(institution.nameKey, institution);
    console.log(`Institution ready: "${institution.name}" (${institution._id})`);
  }

  let updated = 0;
  let alreadyLinked = 0;
  let skippedNoName = 0;

  const users = await User.find({}, { institution: 1, institutionId: 1 });
  for (const user of users) {
    if (user.institutionId) {
      alreadyLinked += 1;
      continue;
    }

    const nameKey =
      typeof user.institution === 'string'
        ? user.institution.trim().replace(/\s+/g, ' ').toLowerCase()
        : '';

    const institution = institutionByName.get(nameKey);
    if (!institution) {
      skippedNoName += 1;
      console.log(
        `Skipping user ${user._id}: no institution name to migrate`
      );
      continue;
    }

    user.institutionId = institution._id;
    await user.save();
    updated += 1;
  }

  const institutionsAfter = await Institution.countDocuments();
  const unlinked = await User.countDocuments({ institutionId: null });

  console.log('--- Migration summary ---');
  console.log(`Institutions before: ${institutionsBefore}`);
  console.log(`Institutions after:  ${institutionsAfter}`);
  console.log(`Users updated:       ${updated}`);
  console.log(`Users already linked: ${alreadyLinked}`);
  console.log(`Users skipped (no institution name): ${skippedNoName}`);
  console.log(`Users still unlinked: ${unlinked}`);
};

run()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error(`Migration failed: ${error.message}`);
    try {
      await mongoose.disconnect();
    } catch {
      // Ignore disconnect errors on the failure path.
    }
    process.exit(1);
  });
