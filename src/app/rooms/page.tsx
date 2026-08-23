'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getAnonymousId } from '@/lib/anonymousId';

interface RoomItem {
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
  createdAt: string;
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Form states
  const [createName, setCreateName] = useState('');
  const [createUserName, setCreateUserName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinUserName, setJoinUserName] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const anonId = getAnonymousId();
      const res = await fetch(`/api/rooms?anonymousId=${encodeURIComponent(anonId)}`);
      if (res.ok) {
        const data = await res.json();
        setRooms(data.rooms || []);
      }
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!createName.trim() || !createUserName.trim()) {
      setFormError('Please enter both Room Name and your Username.');
      return;
    }

    try {
      setSubmitting(true);
      const anonId = getAnonymousId();
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: createName.trim(),
          userName: createUserName.trim(),
          anonymousId: anonId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create room');
      }

      setCreateName('');
      setCreateUserName('');
      setShowCreateModal(false);
      fetchRooms();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create room';
      setFormError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!joinCode.trim() || !joinUserName.trim()) {
      setFormError('Please enter both Room Code and your Username.');
      return;
    }

    try {
      setSubmitting(true);
      const anonId = getAnonymousId();
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: joinCode.trim(),
          userName: joinUserName.trim(),
          anonymousId: anonId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to join room');
      }

      setJoinCode('');
      setJoinUserName('');
      setShowJoinModal(false);
      fetchRooms();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to join room';
      setFormError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="container page">
      {/* Header section with responsive flex */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
        <div>
          <h1 className="page-title">Squad Rooms</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Private 1-month anonymous challenges. Upload once on your dashboard to sync all rooms!
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setFormError(null);
              setShowJoinModal(true);
            }}
            className="btn btn-secondary"
          >
            Join Room
          </button>

          <button
            onClick={() => {
              setFormError(null);
              setShowCreateModal(true);
            }}
            className="btn btn-primary"
          >
            Create Room
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : rooms.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
          {rooms.map((room) => (
            <div
              key={room.code}
              style={{
                background: 'var(--surface)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border)',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'all var(--transition)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text)' }}>{room.name}</h2>
                  <button
                    onClick={() => copyToClipboard(room.code)}
                    title="Click to copy room code"
                    style={{
                      background: 'var(--accent-bg)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--text)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '4px 8px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      letterSpacing: '0.5px',
                    }}
                  >
                    {copiedCode === room.code ? 'Copied' : room.code}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '14px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                  <span>{room.memberCount} member{room.memberCount !== 1 ? 's' : ''}</span>
                  <span>Month {room.currentChallenge?.challengeNumber || 1}</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    marginBottom: '20px',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '2px' }}>
                    1-Month Challenge
                  </div>
                  {formatDate(room.currentChallenge.startDate)} — {formatDate(room.currentChallenge.endDate)}
                </div>
              </div>

              <Link
                href={`/rooms/${room.code}`}
                className="btn btn-secondary"
                style={{ width: '100%', textAlign: 'center' }}
              >
                Enter Squad Room ➔
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text)' }}>
            No Squad Rooms Yet
          </h3>
          <p style={{ color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto 20px', fontSize: '0.85rem' }}>
            Create a private room for your friends, or enter a 6-character room code to join their challenge!
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                setFormError(null);
                setShowCreateModal(true);
              }}
              className="btn btn-primary"
            >
              Create Room
            </button>
            <button
              onClick={() => {
                setFormError(null);
                setShowJoinModal(true);
              }}
              className="btn btn-secondary"
            >
              Join with Code
            </button>
          </div>
        </div>
      )}

      {/* CREATE ROOM MODAL */}
      {showCreateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.8)',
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
              padding: '28px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 48px rgba(0,0,0,0.6)',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>Create Squad Room</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
              Starts a 1-month anonymous challenge for your group.
            </p>

            {formError && (
              <div
                style={{
                  background: 'var(--error-bg)',
                  border: '1px solid rgba(248,113,113,0.3)',
                  color: 'var(--error)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem',
                  marginBottom: '16px',
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateRoom}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Room Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Design Team, Hostel Boys"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '22px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Your Username (For Month-End Reveal)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul, Alex"
                  value={createUserName}
                  onChange={(e) => setCreateUserName(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JOIN ROOM MODAL */}
      {showJoinModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.8)',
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
              padding: '28px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 48px rgba(0,0,0,0.6)',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>Join Squad Room</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
              Enter the room code shared by your friend.
            </p>

            {formError && (
              <div
                style={{
                  background: 'var(--error-bg)',
                  border: '1px solid rgba(248,113,113,0.3)',
                  color: 'var(--error)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.85rem',
                  marginBottom: '16px',
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleJoinRoom}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Room Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. SQ-8A2F"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="restore-input"
                  style={{
                    width: '100%',
                    letterSpacing: '1px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                  }}
                  required
                />
              </div>

              <div style={{ marginBottom: '22px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Your Username (For Month-End Reveal)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Priya, Sam"
                  value={joinUserName}
                  onChange={(e) => setJoinUserName(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Joining...' : 'Join Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
