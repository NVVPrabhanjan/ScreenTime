'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface DailyData {
  date: string;
  totalMinutes: number;
  hours: number;
  minutes: number;
}

interface MonthlyChartProps {
  data: DailyData[];
}

interface TooltipPayloadItem {
  value: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const mins = payload[0].value;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return (
      <div
        style={{
          background: '#1a1a1f',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '8px',
          padding: '8px 12px',
          fontSize: '0.75rem',
        }}
      >
        <div style={{ color: '#52525b', marginBottom: '2px' }}>{label}</div>
        <div style={{ color: '#e4e4e7', fontWeight: 600 }}>
          {h}h {m}m
        </div>
      </div>
    );
  }
  return null;
}

export default function MonthlyChart({ data }: MonthlyChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="chart-section">
        <div className="chart-header">
          <h3 className="chart-title">Daily Breakdown</h3>
        </div>
        <div className="empty-state" style={{ padding: '40px 20px' }}>
          <div className="empty-icon">📊</div>
          <p className="empty-text">No data yet</p>
        </div>
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    day: new Date(d.date + 'T00:00:00').getDate().toString(),
  }));

  return (
    <div className="chart-section">
      <div className="chart-header">
        <h3 className="chart-title">Daily Breakdown</h3>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart
          data={chartData}
          margin={{ top: 0, right: 0, left: -24, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.03)"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#52525b', fontSize: 11 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#52525b', fontSize: 11 }}
            tickFormatter={(v: number) => `${Math.floor(v / 60)}h`}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(255,255,255,0.02)' }}
          />
          <Bar
            dataKey="totalMinutes"
            fill="#818cf8"
            radius={[3, 3, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
