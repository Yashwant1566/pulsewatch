const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator(value) {
          try {
            const url = new URL(value);
            return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
          } catch {
            return false;
          }
        },
        message: 'URL must use http or https',
      },
    },
    intervalMinutes: {
      type: Number,
      enum: [1, 5, 10, 15, 30, 60],
      default: 5,
      required: true,
    },
    visibility: { type: String, enum: ['private', 'public'], default: 'private', required: true },
    isActive: { type: Boolean, default: true, required: true },
    consecutiveFailures: { type: Number, min: 0, default: 0, required: true },
    lastCheckedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

monitorSchema.set('toJSON', {
  transform(_document, value) {
    delete value.__v;
    value.id = value._id.toString();
    delete value._id;
    return value;
  },
});

monitorSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.models.Monitor || mongoose.model('Monitor', monitorSchema);
