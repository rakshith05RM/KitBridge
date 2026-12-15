require('dns').setServers(['8.8.8.8','1.1.1.1']);
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Institution = require('../models/Institution');
const User = require('../models/User');

const colleges = [
['INST001','Aakash College of Engineering','admin@aakashengineering.com'],
['INST002','Bhargavi College of Engineering','admin@bhargaviengineering.com'],
['INST003','KNM College of Engineering','admin@knmengineering.com'],
['INST004','Vishwa Institute of Technology','admin@vishwatech.com'],
['INST005','Arogya College of Medical Sciences','admin@arogyamedical.com'],
['INST006','Sanjeevani Medical College','admin@sanjeevanimedical.com'],
['INST007','Shree Devi Institute of Medical Sciences','admin@shreedevimedical.com'],
['INST008','Pragathi PU College','admin@pragathipu.com'],
['INST009','Vidya Degree College','admin@vidyadegree.com'],
['INST010','Akshara College of Arts and Commerce','admin@aksharacollege.com']
];

async function run() {
  const password = process.env.COLLEGE_ADMIN_PASSWORD;
  if (!password || password.length < 6) throw new Error('Admin password must be at least 6 characters.');

  await mongoose.connect(process.env.MONGODB_URI);

  const old = await Institution.findByName('ABC College of Engineering');
  if (old) {
    await User.updateMany(
      { institutionId: old._id, role: 'student' },
      { $unset: { institutionId: 1, institution: 1 } }
    );
    await User.deleteOne({
      email: 'admin@abcengineering.com',
      role: 'institution_admin',
      institutionId: old._id
    });
    await Institution.deleteOne({ _id: old._id });
    console.log('Removed ABC institution and its admin; student accounts preserved.');
  }

  for (const [code, name, email] of colleges) {
    const institution = await Institution.findOrCreateByName(name, { code });
    if (institution.code !== code) {
      institution.code = code;
      await institution.save();
    }

    const existing = await User.findOne({ email });
    if (!existing) {
      await User.createPrivileged({
        name: name + ' Admin',
        email,
        password,
        institution: institution.name,
        institutionId: institution._id,
        role: 'institution_admin'
      });
      console.log('CREATED:', code, name, email);
    } else {
      console.log('ADMIN ALREADY EXISTS:', code, email);
    }
  }

  console.log('Finished setting up 10 colleges.');
}

run()
  .catch(error => { console.error('ERROR:', error.message); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect(); });

