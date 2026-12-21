const mongoose = require('mongoose');

const alertChannelSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: ['discord', 'email'], required: true },
    target: { type: String, required: true, trim: true, maxlength: 2048, select: false },
    enabled: { type: Boolean, default: true, required: true },
  },
  { timestamps: true },
);

alertChannelSchema.set('toJSON', {
  transform(_doc, value) {
    delete value.target;
    delete value.__v;
    value.id = value._id.toString();
    delete value._id;
    return value;
  },
});

alertChannelSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.models.AlertChannel || mongoose.model('AlertChannel', alertChannelSchema);
