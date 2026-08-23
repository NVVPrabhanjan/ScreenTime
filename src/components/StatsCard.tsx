interface StatsCardProps {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
}

export default function StatsCard({ label, value, unit, sub }: StatsCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value">
        {value}
        {unit && <span> {unit}</span>}
      </div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  );
}
