const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Institution = require('./Institution');

// Roles that must never be self-assigned through public registration.
const PRIVILEGED_ROLES = ['sports_manager', 'institution_admin'];

// Marks documents created by trusted server-side code (seed scripts and
// admin-only actions). Public registration builds a document from request
// data and has no way to add itself to this set, so it can never smuggle
// in a privileged role.
const privilegedCreations = new WeakSet();

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      // Checked against the plain-text password, before it is hashed.
      minlength: [6, 'Password must be at least 6 characters long'],
      // Never returned by queries (find, findOne, ...). Login code must
      // explicitly request it with .select('+password').
      select: false,
    },
    institution: {
      type: String,
      // Legacy free-text name, kept until the institutionId backfill is
      // verified. New flows use institutionId; registration no longer
      // requires this field.
      required: false,
      trim: true,
    },
    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institution',
      index: true,
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'sports_manager', 'institution_admin'],
        message: '{VALUE} is not a supported role',
      },
      default: 'student',
      required: [true, 'Please provide a role'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Defence in depth: never serialize the password hash, even from a
      // document that was loaded with .select('+password').
      transform: (doc, returnedDoc) => {
        delete returnedDoc.password;
        return returnedDoc;
      },
    },
  }
);

// Public registration must never grant privileged roles: a brand-new user
// registered with one is downgraded to 'student'. Trusted server-side code
// can still create a privileged user via User.createPrivileged() below,
// and an existing user can be promoted later; neither path is reachable
// from request data.
userSchema.pre('validate', function () {
  if (
    this.$isNew &&
    PRIVILEGED_ROLES.includes(this.role) &&
    !privilegedCreations.has(this)
  ) {
    this.role = 'student';
  }
});

// Hash the password before saving, but only when it was actually changed,
// so re-saving a user (e.g. a profile update) does not hash the hash.
// Keep the legacy institution string in sync with the trusted referenced
// record. When institutionId is set, the display name always comes from
// the Institution document — never from client-supplied text.
userSchema.pre('validate', async function () {
  if (!this.institutionId) {
    return;
  }

  const institution = await Institution.findById(this.institutionId).select('name');
  if (!institution) {
    this.invalidate('institutionId', 'Please choose a valid institution');
    return;
  }

  this.institution = institution.name;
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare a plain-text password (e.g. at login) with the stored hash.
userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!enteredPassword || !this.password) {
    return false;
  }

  return bcrypt.compare(enteredPassword, this.password);
};

// Alias using the name many MERN tutorials use for the same check, so
// login code can call either user.comparePassword(...) or
// user.matchPassword(...).
userSchema.methods.matchPassword = userSchema.methods.comparePassword;

const User = mongoose.model('User', userSchema);

// Trusted internal creation of a privileged account (seed scripts /
// admin-only endpoints). Never call this with unfiltered request data:
// the public registration endpoint must create students only.
User.createPrivileged = async function (userData = {}) {
  const user = new User(userData);
  privilegedCreations.add(user);
  await user.save();
  return user;
};

module.exports = User;
