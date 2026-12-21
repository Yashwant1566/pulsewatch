const mongoose = require('mongoose');

const NINETY_DAYS_IN_SECONDS = 90 * 24 * 60 * 60;

const checkResultSchema = new mongoose.Schema(
  {
    monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
    statusCode: { type: Number, min: 100, max: 599, default: null },
    responseTimeMs: { type: Number, min: 0, required: true },
    success: { type: Boolean, required: true },
    checkedAt: { type: Date, default: Date.now, required: true },
  },
  { timestamps: true },
);

checkResultSchema.set('toJSON', {
  transform(_document, value) {
    delete value.__v;
    value.id = value._id.toString();
    delete value._id;
    return value;
  },
});

checkResultSchema.index({ monitor: 1, checkedAt: -1 });
checkResultSchema.index({ checkedAt: 1 }, { expireAfterSeconds: NINETY_DAYS_IN_SECONDS });

module.exports = mongoose.models.CheckResult || mongoose.model('CheckResult', checkResultSchema);
