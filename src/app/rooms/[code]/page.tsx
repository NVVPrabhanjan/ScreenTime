'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { getAnonymousId } from '@/lib/anonymousId';

interface LeaderboardItem {
  id: string;
  alias: string;
  isCurrentUser: boolean;
  hasUploaded: boolean;
  hours: number;
  minutes: number;
  totalMinutes: number;
  updatedAt: string | null;
}

interface RankingItem {
  rank: number;
  userName: string;
  totalHours: number;
  totalMinutes: number;
  avgDailyHours: number;
  avgDailyMinutes: number;
  daysActive: number;
}

interface PastResult {
  challengeNumber: number;
  startDate: string;
  endDate: string;
  rankings: RankingItem[];
  revealedAt: string;
}

interface RoomDetails {
  code: string;
  name: string;
  currentChallenge: {
    startDate: string;
    endDate: string;
    challengeNumber: number;
    isCompleted: boolean;
  };
  memberCount: number;
  isCreator: boolean;
}

export default function SingleRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);

  const [room, setRoom] = useState<RoomDetails | null>(null);
  const [todayLeaderboard, setTodayLeaderboard] = useState<LeaderboardItem[]>([]);
  const [pastResults, setPastResults] = useState<PastResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'today' | 'past'>('today');
  const [copied, setCopied] = useState(false);
  const [showRulesPopup, setShowRulesPopup] = useState(false);

  const fetchRoomDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const anonId = getAnonymousId();
      const res = await fetch(
        `/api/rooms/${code}?anonymousId=${encodeURIComponent(anonId)}`
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch room details');
      }

      setRoom(data.room);
      setTodayLeaderboard(data.todayLeaderboard || []);
      setPastResults(data.pastResults || []);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Error loading room';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomDetails();
  }, [code]);

  const copyShareLink = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getDaysRemaining = (endDateStr: string) => {
    const end = new Date(endDateStr).getTime();
    const now = new Date().getTime();
    const diff = Math.max(0, end - now);
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="container page">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="container page">
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '40px 24px',
            textAlign: 'center',
            maxWidth: '480px',
            margin: '40px auto',
          }}
        >
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text)' }}>
            {error || 'Room not found'}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.85rem' }}>
            You may need to join this room first using the room code.
          </p>
          <Link
            href="/rooms"
            className="btn btn-primary"
          >
            ← Back to Squad Rooms
          </Link>
        </div>
      </div>
    );
  }

  const daysLeft = getDaysRemaining(room.currentChallenge.endDate);
  const maxTodayMinutes = Math.max(...todayLeaderboard.map((item) => item.totalMinutes), 1);

  return (
    <div className="container page">
      {/* Top Back Navigation */}
      <Link
        href="/rooms"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          color: 'var(--text-muted)',
          fontSize: '0.85rem',
          marginBottom: '18px',
          fontWeight: 500,
        }}
      >
        ← Back to Squad Rooms
      </Link>

      {/* Room Header Card */}
      <div
        style={{
          background: 'var(--surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          padding: '22px 24px',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <h1 className="page-title" style={{ margin: 0, fontSize: '1.35rem', color: 'var(--text)' }}>
                {room.name}
              </h1>
              <button
                onClick={copyShareLink}
                style={{
                  background: 'var(--accent-bg)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--text)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 8px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                Code: {room.code} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
              {room.memberCount} member{room.memberCount !== 1 ? 's' : ''} • Month {room.currentChallenge.challengeNumber}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowRulesPopup(true)}
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.8rem' }}
            >
              Rules & Info
            </button>

            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 12px',
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Challenge Status
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text)' }}>
                {daysLeft} Days Left
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          borderBottom: '1px solid var(--border)',
          marginBottom: '20px',
          paddingBottom: '2px',
        }}
      >
        <button
          onClick={() => setActiveTab('today')}
          style={{
            padding: '10px 16px',
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
            background: activeTab === 'today' ? 'var(--surface)' : 'transparent',
            border: activeTab === 'today' ? '1px solid var(--border)' : 'none',
            borderBottom: activeTab === 'today' ? '3px solid var(--accent)' : 'none',
            color: activeTab === 'today' ? 'var(--text)' : 'var(--text-muted)',
            fontWeight: activeTab === 'today' ? 700 : 500,
            fontSize: '0.85rem',
          }}
        >
          Today's Feed
        </button>

        <button
          onClick={() => setActiveTab('past')}
          style={{
            padding: '10px 16px',
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
            background: activeTab === 'past' ? 'var(--surface)' : 'transparent',
            border: activeTab === 'past' ? '1px solid var(--border)' : 'none',
            borderBottom: activeTab === 'past' ? '3px solid var(--accent)' : 'none',
            color: activeTab === 'past' ? 'var(--text)' : 'var(--text-muted)',
            fontWeight: activeTab === 'past' ? 700 : 500,
            fontSize: '0.85rem',
          }}
        >
          Revealed Past Months ({pastResults.length})
        </button>
      </div>

      {/* TAB 1: TODAY'S ANONYMOUS LEADERBOARD */}
      {activeTab === 'today' && (
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {todayLeaderboard.map((item, index) => {
              const rank = index + 1;
              const isTop = rank === 1 && item.hasUploaded;
              const progressPercentage = Math.round((item.totalMinutes / maxTodayMinutes) * 100);

              return (
                <div
                  key={item.id}
                  style={{
                    background: 'var(--surface)',
                    border: item.isCurrentUser
                      ? '1px solid var(--accent-border)'
                      : '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    transition: 'all var(--transition)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: isTop ? 'var(--accent)' : 'var(--bg)',
                          color: 'var(--text)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {rank}
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
                            {item.alias}
                          </span>
                          {isTop && (
                            <span
                              style={{
                                background: 'var(--accent-bg)',
                                color: 'var(--text)',
                                border: '1px solid var(--accent-border)',
                                borderRadius: 'var(--radius-sm)',
                                padding: '2px 6px',
                                fontSize: '0.7rem',
                                fontWeight: 600,
                              }}
                            >
                              Top Scroller
                            </span>
                          )}
                          {item.isCurrentUser && (
                            <span
                              style={{
                                background: 'rgba(243, 244, 244, 0.1)',
                                color: 'var(--text)',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--radius-sm)',
                                padding: '2px 6px',
                                fontSize: '0.7rem',
                                fontWeight: 600,
                              }}
                            >
                              You Today
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      {item.hasUploaded ? (
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)' }}>
                          {item.hours}h {item.minutes}m
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Pending upload
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {item.hasUploaded && (
                    <div
                      style={{
                        width: '100%',
                        height: '5px',
                        background: 'var(--bg)',
                        borderRadius: '3px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${progressPercentage}%`,
                          height: '100%',
                          background: 'var(--accent)',
                          borderRadius: '3px',
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: REVEALED PAST MONTHS */}
      {activeTab === 'past' && (
        <div>
          {pastResults.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {pastResults.map((pr) => (
                <div
                  key={pr.challengeNumber}
                  style={{
                    background: 'var(--surface)',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border)',
                    padding: '20px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text)' }}>
                        Month {pr.challengeNumber} Final Leaderboard
                      </h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {formatDate(pr.startDate)} – {formatDate(pr.endDate)}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {pr.rankings.map((rk) => (
                      <div
                        key={rk.userName}
                        style={{
                          background: 'var(--bg)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '12px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                            #{rk.rank}
                          </span>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text)' }}>
                            {rk.userName}
                          </span>
                          {rk.rank === 1 && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Top</span>}
                          {rk.rank === pr.rankings.length && pr.rankings.length > 1 && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Lowest</span>
                          )}
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)' }}>
                            {rk.totalHours}h {rk.totalMinutes}m
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            Avg: {rk.avgDailyHours}h {rk.avgDailyMinutes}m/day
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>
                Month 1 Challenge in Progress
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
                Rankings & original usernames will be unlocked automatically when this period ends on{' '}
                <strong style={{ color: 'var(--text)' }}>{formatDate(room.currentChallenge.endDate)}</strong>.
              </p>
            </div>
          )}
        </div>
      )}

      {/* RULES & PRIVACY POPUP MODAL */}
      {showRulesPopup && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.82)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border-hover)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 20px 48px rgba(0,0,0,0.6)',
              position: 'relative',
            }}
          >
            <button
              onClick={() => setShowRulesPopup(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                color: 'var(--text-muted)',
                fontSize: '1.2rem',
              }}
            >
              ✕
            </button>

            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '14px', color: 'var(--text)' }}>
              Squad Rules & Privacy
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <div>
                <strong style={{ color: 'var(--text)', display: 'block', marginBottom: '2px' }}>
                  1-Month Anonymous Challenge
                </strong>
                30-day challenge cycle. Daily names rotate every 24 hours automatically. Usernames stay secret until the month ends.
              </div>

              <div>
                <strong style={{ color: 'var(--text)', display: 'block', marginBottom: '2px' }}>
                  Global Upload Sync
                </strong>
                Upload once on your home dashboard and it immediately syncs with all your joined rooms.
              </div>

              <div>
                <strong style={{ color: 'var(--text)', display: 'block', marginBottom: '2px' }}>
                  Today-Only Screen Time
                </strong>
                Only today's latest upload is visible to group members. Past daily stats of other users are hidden.
              </div>
            </div>

            <button
              onClick={() => setShowRulesPopup(false)}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '20px' }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
