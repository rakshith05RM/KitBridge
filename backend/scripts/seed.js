// Trusted operator script: create the first institution and the first
// institution_admin account. This is the ONLY supported bootstrap path —
// public registration can never create privileged accounts, and no HTTP
// endpoint exposes institution creation.
//
// Configuration comes from environment variables only (backend/.env or
// the shell). Secrets are never printed.
//
//   SEED_INSTITUTION_NAME="KitBridge College"
//   SEED_ADMIN_NAME="Institution Admin"
//   SEED_ADMIN_EMAIL="admin@kitbridge.example.com"
//   SEED_ADMIN_PASSWORD="..."
//   node backend/scripts/seed.js
//
// Optional: SEED_INSTITUTION_CODE, SEED_INSTITUTION_LOCATION,
// SEED_INSTITUTION_CONTACT_EMAIL.
//
// Idempotent for the institution (find-or-create by normalized name). If
// an admin with SEED_ADMIN_EMAIL already exists, the script reports it
// and does not overwrite the password.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Institution = require('../models/Institution');

const normalizeEmail = (email) =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const run = async () => {
  const institutionName = (process.env.SEED_INSTITUTION_NAME || '').trim();
  const adminName = (process.env.SEED_ADMIN_NAME || '').trim();
  const adminEmail = normalizeEmail(process.env.SEED_ADMIN_EMAIL);
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || '';

  const missing = [];
  if (!institutionName) missing.push('SEED_INSTITUTION_NAME');
  if (!adminName) missing.push('SEED_ADMIN_NAME');
  if (!adminEmail) missing.push('SEED_ADMIN_EMAIL');
  if (!adminPassword) missing.push('SEED_ADMIN_PASSWORD');
  if (missing.length > 0) {
    throw new Error(
      `Missing required seed environment variables: ${missing.join(', ')}`
    );
  }

  await connectDB();

  const institution = await Institution.findOrCreateByName(institutionName, {
    code: process.env.SEED_INSTITUTION_CODE || '',
    location: process.env.SEED_INSTITUTION_LOCATION || '',
    contactEmail: normalizeEmail(process.env.SEED_INSTITUTION_CONTACT_EMAIL),
  });
  console.log(`Institution ready: "${institution.name}" (${institution._id})`);

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (existingAdmin) {
    console.log(
      `Admin already exists for ${adminEmail} with role "${existingAdmin.role}" — nothing changed.`
    );
    return;
  }

  await User.createPrivileged({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    institution: institution.name,
    institutionId: institution._id,
    role: 'institution_admin',
  });

  console.log(
    `Created institution_admin ${adminEmail} for "${institution.name}".`
  );
};

run()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error(`Seed failed: ${error.message}`);
    try {
      await mongoose.disconnect();
    } catch {
      // Ignore disconnect errors on the failure path.
    }
    process.exit(1);
  });
