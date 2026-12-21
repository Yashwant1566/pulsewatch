const crypto = require('node:crypto');
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    statusPageSlug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      default: () => crypto.randomBytes(8).toString('hex'),
    },
    isActive: { type: Boolean, default: true, required: true },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  transform(_document, value) {
    delete value.passwordHash;
    delete value.__v;
    value.id = value._id.toString();
    delete value._id;
    return value;
  },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
