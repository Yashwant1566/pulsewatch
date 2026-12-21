const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const Monitor = require('../models/Monitor');
const User = require('../models/User');
const HttpError = require('../errors/HttpError');

async function getPublicStatus(req, res) {
  const user = await User.findOne({ statusPageSlug: req.params.slug, isActive: true }).select('email statusPageSlug');
  if (!user) throw new HttpError(404, 'STATUS_PAGE_NOT_FOUND', 'Public status page not found');
  const monitors = await Monitor.find({ owner: user._id, visibility: 'public', isActive: true }).sort({ createdAt: 1 }).lean();
  const since = new Date(Date.now() - 90 * 86_400_000);
  const services = await Promise.all(monitors.map(async (monitor) => {
    const [latest, metrics] = await Promise.all([
      CheckResult.findOne({ monitor: monitor._id }).sort({ checkedAt: -1 }).lean(),
      CheckResult.aggregate([
        { $match: { monitor: monitor._id, checkedAt: { $gte: since } } },
        { $group: { _id: null, total: { $sum: 1 }, success: { $sum: { $cond: ['$success', 1, 0] } } } },
      ]),
    ]);
    const result = metrics[0] || { total: 0, success: 0 };
    return {
      id: monitor._id.toString(),
      name: monitor.name,
      url: monitor.url,
      status: !latest ? 'pending' : latest.success ? 'up' : 'down',
      uptimePercent: result.total ? Number(((result.success / result.total) * 100).toFixed(2)) : null,
      lastCheckedAt: latest?.checkedAt || null,
    };
  }));
  const incidents = await Incident.find({ owner: user._id, monitor: { $in: monitors.map(({ _id }) => _id) } })
    .select('monitor status openedAt resolvedAt downtimeSeconds')
    .populate('monitor', 'name')
    .sort({ openedAt: -1 })
    .limit(10);

  return res.json({
    page: { slug: user?.statusPageSlug || req.params.slug, name: user?.email?.split('@')[0] || 'PulseWatch' },
    status: services.some((service) => service.status === 'down') ? 'degraded' : 'operational',
    services,
    incidents,
    updatedAt: new Date(),
  });
}

module.exports = { getPublicStatus };
