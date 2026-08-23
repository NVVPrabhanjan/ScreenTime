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
          background: '#2C2C2C',
          border: '1px solid rgba(243, 244, 244, 0.2)',
          borderRadius: '8px',
          padding: '8px 12px',
          fontSize: '0.8rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ color: '#959696', marginBottom: '2px', fontSize: '0.75rem' }}>{label}</div>
        <div style={{ color: '#F3F4F4', fontWeight: 700 }}>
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
          margin={{ top: 10, right: 0, left: -24, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(243, 244, 244, 0.05)"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#959696', fontSize: 11 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#959696', fontSize: 11 }}
            tickFormatter={(v: number) => `${Math.floor(v / 60)}h`}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(133, 57, 83, 0.15)' }}
          />
          <Bar
            dataKey="totalMinutes"
            fill="#853953"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
