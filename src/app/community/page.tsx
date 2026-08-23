'use client';

import { useState, useEffect } from 'react';
import StatsCard from '@/components/StatsCard';
import CommunityCard from '@/components/CommunityCard';

interface FeedItem {
  id: string;
  displayName: string;
  extractedTime: {
    hours: number;
    minutes: number;
    totalMinutes: number;
  };
  date: string;
}

interface CommunityStats {
  totalEntries: number;
  todayAvgMinutes: number;
  todayAvgHours: number;
  todayAvgRemainingMinutes: number;
}

export default function CommunityPage() {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [communityStats, setCommunityStats] =
    useState<CommunityStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeed = async () => {
      try {
        const res = await fetch('/api/feed?limit=30');
        if (res.ok) {
          const data = await res.json();
          setFeed(data.feed);
          setCommunityStats(data.communityStats);
        }
      } catch (err) {
        console.error('Failed to fetch feed:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeed();
  }, []);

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
      <h1 className="page-title">Community</h1>
      <p className="page-subtitle">
        See how others are doing — all names are randomized every time
      </p>

      {communityStats && communityStats.totalEntries > 0 && (
        <div
          className="stats-grid"
          style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}
        >
          <StatsCard
            label="Community Average Today"
            value={`${communityStats.todayAvgHours}h ${communityStats.todayAvgRemainingMinutes}m`}
          />
          <StatsCard
            label="Total Entries"
            value={communityStats.totalEntries.toString()}
            sub="recent uploads"
          />
        </div>
      )}

      {feed.length > 0 ? (
        <div className="feed-grid animate-in">
          {feed.map((item) => (
            <CommunityCard
              key={item.id}
              displayName={item.displayName}
              hours={item.extractedTime.hours}
              minutes={item.extractedTime.minutes}
              date={item.date}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <p className="empty-text">
            No entries yet. Be the first to upload!
          </p>
        </div>
      )}
    </div>
  );
}
