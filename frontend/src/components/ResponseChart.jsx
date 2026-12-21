import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function ResponseChart({ checks, compact = false }) {
  const points = [...checks].reverse().map((check) => ({
    time: new Date(check.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    response: check.success ? check.responseTimeMs : null,
    result: check.success ? 'Success' : 'Failed',
  }));
  if (!points.length) return <div className="chart-empty">Response times will appear after the first check.</div>;

  return (
    <div className={compact ? 'dashboard-chart-plot' : 'response-chart'}>
      <ResponsiveContainer width="100%" height={compact ? 130 : 220}>
        <AreaChart data={points} margin={{ top: 8, right: compact ? 3 : 8, bottom: 0, left: compact ? -24 : -16 }}>
          <defs>
            <linearGradient id={compact ? 'dashboardFill' : 'responseFill'} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#329c7b" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#329c7b" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e8efeb" strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="time" hide={compact} tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: '#87918b', fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: '#87918b', fontSize: 11 }} tickFormatter={(value) => `${value}ms`} />
          <Tooltip contentStyle={{ border: '1px solid #e5ece8', borderRadius: 12, boxShadow: '0 10px 30px #193c2c12' }} formatter={(value, _name, item) => [value == null ? item.payload.result : `${value} ms`, 'Response']} />
          <Area type="monotone" dataKey="response" stroke="#228d70" strokeWidth={compact ? 2 : 2.5} fill={`url(#${compact ? 'dashboardFill' : 'responseFill'})`} connectNulls={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
