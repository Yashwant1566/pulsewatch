const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', required: true },
    openedAt: { type: Date, default: Date.now, required: true },
    resolvedAt: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          return this.status !== 'resolved' || value instanceof Date;
        },
        message: 'Resolved incidents must have a resolvedAt timestamp',
      },
    },
    downtimeSeconds: { type: Number, min: 0, default: 0, required: true },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

incidentSchema.set('toJSON', {
  transform(_document, value) {
    delete value.__v;
    value.id = value._id.toString();
    delete value._id;
    return value;
  },
});

incidentSchema.index({ monitor: 1, openedAt: -1 });
incidentSchema.index({ owner: 1, status: 1, openedAt: -1 });
incidentSchema.index({ monitor: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });

module.exports = mongoose.models.Incident || mongoose.model('Incident', incidentSchema);
