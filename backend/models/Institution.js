const mongoose = require('mongoose');

// Normalize an institution name the same way everywhere (migration,
// seed script and any future creates all compare institutions by this
// key), so "KitBridge College", " kitbridge college " and
// "KITBRIDGE COLLEGE" are one institution, not three.
const normalizeInstitutionName = (name) =>
  typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').toLowerCase() : '';

const institutionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide the institution name'],
      trim: true,
      maxlength: [120, 'Institution name must be at most 120 characters'],
    },
    // Lowercased, whitespace-collapsed copy of name with a unique index.
    // All institution lookups by name go through this field.
    nameKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      maxlength: [30, 'Institution code must be at most 30 characters'],
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [200, 'Location must be at most 200 characters'],
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      match: [
        /^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid contact email',
      ],
    },
  },
  { timestamps: true }
);

institutionSchema.pre('validate', function () {
  this.nameKey = normalizeInstitutionName(this.name);
});

// Find an institution by its (display) name, ignoring case and extra
// whitespace. Returns null when there is no match.
institutionSchema.statics.findByName = function (name) {
  return this.findOne({ nameKey: normalizeInstitutionName(name) });
};

// Find-or-create by name. When creating, extra fields (code, location,
// contactEmail) from `attrs` are stored; an existing record is returned
// unchanged. Used by the migration and seed scripts only.
institutionSchema.statics.findOrCreateByName = async function (name, attrs = {}) {
  const nameKey = normalizeInstitutionName(name);
  const existing = await this.findOne({ nameKey });
  if (existing) {
    return existing;
  }

  const displayName =
    typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : name;

  return this.create({
    name: displayName,
    nameKey,
    code: attrs.code || '',
    location: attrs.location || '',
    contactEmail: attrs.contactEmail || '',
  });
};

const Institution = mongoose.model('Institution', institutionSchema);

module.exports = Institution;
module.exports.normalizeInstitutionName = normalizeInstitutionName;
