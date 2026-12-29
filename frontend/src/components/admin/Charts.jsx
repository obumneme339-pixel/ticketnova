export function TrendChart({ data = [] }) {
  if (!data.length) {
    return <div className="admin-empty">No data yet</div>;
  }

  const maxRev = Math.max(...data.map((d) => d.revenue || 0), 1);
  const maxBook = Math.max(...data.map((d) => d.bookings || 0), 1);

  const width = 520;
  const height = 180;
  const padding = { top: 20, right: 20, bottom: 34, left: 44 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const step = chartW / Math.max(1, data.length - 1);

  const revPoints = data.map((d, i) => {
    const x = padding.left + i * step;
    const y =
      padding.top + chartH - (Number(d.revenue || 0) / maxRev) * chartH;
    return { x, y, value: d.revenue || 0, label: d.label };
  });

  const bookPoints = data.map((d, i) => {
    const x = padding.left + i * step;
    const y =
      padding.top + chartH - (Number(d.bookings || 0) / maxBook) * chartH;
    return { x, y, value: d.bookings || 0 };
  });

  const revPath = revPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  const bookPath = bookPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const areaPath = `${revPath} L ${padding.left + (data.length - 1) * step} ${
    padding.top + chartH
  } L ${padding.left} ${padding.top + chartH} Z`;

  return (
    <div className="admin-chart-box">
      <div className="admin-chart-legend">
        <span>
          <i className="legend-dot rev" /> Revenue ($)
        </span>
        <span>
          <i className="legend-dot book" /> Bookings
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="admin-svg-chart">
        <defs>
          <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={padding.left}
            x2={padding.left + chartW}
            y1={padding.top + chartH - t * chartH}
            y2={padding.top + chartH - t * chartH}
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="1"
          />
        ))}

        <path d={areaPath} fill="url(#revAreaGrad)" />
        <path d={revPath} fill="none" stroke="#a78bfa" strokeWidth="2.5" />

        <path
          d={bookPath}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {revPoints.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="#a78bfa"
              stroke="#0b1430"
              strokeWidth="1.5"
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#94a3b8"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}