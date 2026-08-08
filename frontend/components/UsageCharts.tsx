import React from 'react';

interface UsageChartsProps {
  dailyRequests: { date: string; count: number }[];
  peakUsage: { hour: string; count: number }[];
}

export default function UsageCharts({ dailyRequests = [], peakUsage = [] }: UsageChartsProps) {
  // --- 1. Line Chart Calculations ---
  const lineChartWidth = 600;
  const lineChartHeight = 200;
  const padding = 30;

  const validDaily = dailyRequests && dailyRequests.length > 0
    ? dailyRequests
    : Array.from({ length: 15 }, (_, idx) => {
        const d = new Date();
        d.setDate(d.getDate() - (14 - idx));
        return { date: d.toISOString().split('T')[0], count: 0 };
      });

  const maxCount = Math.max(...validDaily.map((d) => d.count), 10);
  const totalDays = validDaily.length;

  const points = validDaily.map((item, idx) => {
    const x = padding + (idx * (lineChartWidth - padding * 2)) / (totalDays - 1 || 1);
    // Invert Y since SVG (0,0) is top-left
    const y = lineChartHeight - padding - (item.count * (lineChartHeight - padding * 2)) / maxCount;
    return { x, y, label: item.date, value: item.count };
  });

  const pathD = points.length > 0
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(' ')
    : '';

  // Area path enclosing the line and down to the bottom axis
  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${lineChartHeight - padding} L ${points[0].x} ${lineChartHeight - padding} Z`
    : '';

  // --- 2. Bar Chart Calculations ---
  const barChartWidth = 600;
  const barChartHeight = 150;
  
  const validPeak = peakUsage && peakUsage.length > 0
    ? peakUsage
    : Array.from({ length: 24 }, (_, idx) => ({ hour: `${idx.toString().padStart(2, '0')}:00`, count: 0 }));

  const maxPeakCount = Math.max(...validPeak.map((h) => h.count), 5);
  const barCount = validPeak.length;
  const barPadding = 4;
  const barWidth = (barChartWidth - padding * 2) / barCount - barPadding;

  return (
    <div className="grid md:grid-cols-2 gap-8">
      {/* 1. Request Trends Line Chart */}
      <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl shadow-lg">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Gateway Request Trends</h3>
          <span className="text-[10px] text-gray-500 font-medium">Daily API invocation load (past 30 days)</span>
        </div>

        <div className="relative w-full overflow-x-auto">
          <svg viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`} className="w-full h-auto min-w-[400px]">
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
              const y = padding + r * (lineChartHeight - padding * 2);
              const gridVal = Math.round(maxCount * (1 - r));
              return (
                <g key={idx}>
                  <line
                    x1={padding}
                    y1={y}
                    x2={lineChartWidth - padding}
                    y2={y}
                    stroke="#1e293b"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding - 6}
                    y={y + 3}
                    fill="#64748b"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {gridVal}
                  </text>
                </g>
              );
            })}

            {/* Filled Area */}
            {areaD && <path d={areaD} fill="url(#areaGradient)" />}

            {/* Line Path */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="drop-shadow-[0_0_6px_rgba(34,211,238,0.3)]"
              />
            )}

            {/* Target dots */}
            {points.map((p, idx) => {
              // Only draw dots for key points if list is long to avoid clutter
              if (idx % Math.ceil(totalDays / 10) !== 0 && idx !== totalDays - 1) return null;
              return (
                <g key={idx} className="group">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4"
                    fill="#0f172a"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    className="hover:r-6 hover:fill-cyan-400 transition-all cursor-pointer"
                  />
                  {/* Simple SVG tooltip */}
                  <rect
                    x={p.x - 25}
                    y={p.y - 25}
                    width="50"
                    height="16"
                    rx="4"
                    fill="#020617"
                    stroke="#1e293b"
                    strokeWidth="1"
                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  />
                  <text
                    x={p.x}
                    y={p.y - 14}
                    fill="#fff"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none font-bold"
                  >
                    {p.value}
                  </text>
                </g>
              );
            })}

            {/* X-axis labels */}
            {points.map((p, idx) => {
              if (idx % Math.ceil(totalDays / 4) !== 0 && idx !== totalDays - 1) return null;
              // format label YYYY-MM-DD to MM/DD
              const dateParts = p.label.split('-');
              const labelText = dateParts.length > 2 ? `${dateParts[1]}/${dateParts[2]}` : p.label;
              return (
                <text
                  key={idx}
                  x={p.x}
                  y={lineChartHeight - 8}
                  fill="#64748b"
                  fontSize="8"
                  textAnchor="middle"
                  fontFamily="sans-serif"
                >
                  {labelText}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2. Peak Hours Bar Chart */}
      <div className="border border-gray-900 bg-gray-950/40 p-6 rounded-2xl shadow-lg">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Peak Invocation Hours</h3>
          <span className="text-[10px] text-gray-500 font-medium">Distribution by hour of day (24-hour cycle)</span>
        </div>

        <div className="relative w-full overflow-x-auto">
          <svg viewBox={`0 0 ${barChartWidth} ${barChartHeight}`} className="w-full h-auto min-w-[400px]">
            {/* Gridlines */}
            {[0, 0.5, 1].map((r, idx) => {
              const y = padding + r * (barChartHeight - padding * 2);
              const gridVal = Math.round(maxPeakCount * (1 - r));
              return (
                <g key={idx}>
                  <line
                    x1={padding}
                    y1={y}
                    x2={barChartWidth - padding}
                    y2={y}
                    stroke="#1e293b"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding - 6}
                    y={y + 3}
                    fill="#64748b"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {gridVal}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {validPeak.map((item, idx) => {
              const x = padding + idx * (barWidth + barPadding);
              const valHeight = (item.count * (barChartHeight - padding * 2)) / maxPeakCount;
              const y = barChartHeight - padding - valHeight;
              
              // highlight highest peak hour
              const isPeak = item.count === maxPeakCount && maxPeakCount > 0;

              return (
                <g key={idx} className="group">
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(valHeight, 1)}
                    rx="2"
                    fill={isPeak ? '#22d3ee' : '#334155'}
                    className="hover:fill-cyan-400 transition-colors cursor-pointer"
                  />
                  
                  {/* Tooltip */}
                  <rect
                    x={x - 20}
                    y={y - 22}
                    width="45"
                    height="15"
                    rx="3"
                    fill="#020617"
                    stroke="#1e293b"
                    strokeWidth="1"
                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                  />
                  <text
                    x={x + barWidth / 2}
                    y={y - 12}
                    fill="#fff"
                    fontSize="7"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none font-bold"
                  >
                    {item.count} req
                  </text>
                </g>
              );
            })}

            {/* X-axis time label ticks */}
            {validPeak.map((item, idx) => {
              if (idx % 4 !== 0) return null;
              return (
                <text
                  key={idx}
                  x={padding + idx * (barWidth + barPadding) + barWidth / 2}
                  y={barChartHeight - 8}
                  fill="#64748b"
                  fontSize="8"
                  textAnchor="middle"
                >
                  {item.hour.split(':')[0]}h
                </text>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
