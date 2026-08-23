'use client';

import { useState, useEffect, useCallback } from 'react';
import { getAnonymousId } from '@/lib/anonymousId';
import StatsCard from '@/components/StatsCard';
import MonthlyChart from '@/components/MonthlyChart';

interface DailyBreakdown {
  date: string;
  totalMinutes: number;
  hours: number;
  minutes: number;
  count: number;
}

interface StatsData {
  month: string;
  totalScreenshots: number;
  totalMinutes: number;
  totalHours: number;
  remainingMinutes: number;
  avgMinutesPerDay: number;
  avgHoursPerDay: number;
  avgRemainingMinutes: number;
  uniqueDays: number;
  dailyBreakdown: DailyBreakdown[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const anonymousId = getAnonymousId();
      if (!anonymousId) return;
      const res = await fetch(
        `/api/stats?anonymousId=${encodeURIComponent(anonymousId)}&month=${currentMonth}`
      );
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const navigateMonth = (direction: -1 | 1) => {
    const [year, month] = currentMonth.split('-').map(Number);
    const d = new Date(year, month - 1 + direction, 1);
    setCurrentMonth(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    );
  };

  const monthLabel = (() => {
    const [year, month] = currentMonth.split('-').map(Number);
    return new Date(year, month - 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  })();

  if (loading) {
    return (
      <div className="container page">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Your screen time overview</p>

      <div className="month-selector">
        <button className="month-btn" onClick={() => navigateMonth(-1)}>
          ←
        </button>
        <span className="month-label">{monthLabel}</span>
        <button className="month-btn" onClick={() => navigateMonth(1)}>
          →
        </button>
      </div>

      {stats && stats.totalScreenshots > 0 ? (
        <div className="animate-in">
          <div className="stats-grid">
            <StatsCard
              label="Total Screen Time"
              value={`${stats.totalHours}h ${stats.remainingMinutes}m`}
              sub={`across ${stats.uniqueDays} day${stats.uniqueDays !== 1 ? 's' : ''}`}
            />
            <StatsCard
              label="Daily Average"
              value={`${stats.avgHoursPerDay}h ${stats.avgRemainingMinutes}m`}
              sub="per day"
            />
            <StatsCard
              label="Screenshots"
              value={stats.totalScreenshots.toString()}
              sub="uploaded this month"
            />
          </div>

          <MonthlyChart data={stats.dailyBreakdown} />
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p className="empty-text">
            No data for {monthLabel}.<br />
            Upload a screenshot to get started.
          </p>
        </div>
      )}
    </div>
  );
}
