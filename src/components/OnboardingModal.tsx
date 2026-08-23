'use client';

import { useState, useEffect } from 'react';
import { getAnonymousId, setAnonymousId } from '@/lib/anonymousId';

export default function OnboardingModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<'info' | 'map' | 'recover'>('info');

  // Form states
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [recoverEmail, setRecoverEmail] = useState('');

  // Status states
  const [currentMappedUser, setCurrentMappedUser] = useState<{ userName: string; email: string } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Check on mount if first time or if event triggered
  useEffect(() => {
    const seen = localStorage.getItem('screentime_onboarding_seen');
    if (!seen) {
      setIsOpen(true);
    }

    // Check if user is already mapped
    const checkMapping = async () => {
      try {
        const anonId = getAnonymousId();
        if (anonId) {
          const res = await fetch(`/api/user/map?anonymousId=${encodeURIComponent(anonId)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.mapped && data.user) {
              setCurrentMappedUser(data.user);
              setUserName(data.user.userName);
              setEmail(data.user.email);
            }
          }
        }
      } catch (err) {
        console.error('Failed to check mapping:', err);
      }
    };
    checkMapping();

    // Listen for manual open trigger from Header
    const handleOpenEvent = () => {
      setIsOpen(true);
    };
    window.addEventListener('openOnboardingModal', handleOpenEvent);
    return () => window.removeEventListener('openOnboardingModal', handleOpenEvent);
  }, []);

  const handleClose = () => {
    localStorage.setItem('screentime_onboarding_seen', 'true');
    setIsOpen(false);
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleMapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    if (!userName.trim() || !email.trim()) {
      setErrorMsg('Please enter both Username and Email.');
      return;
    }

    try {
      setSubmitting(true);
      const anonId = getAnonymousId();
      const res = await fetch('/api/user/map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'map',
          anonymousId: anonId,
          userName: userName.trim(),
          email: email.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to map profile');
      }

      setCurrentMappedUser(data.user);
      setStatusMsg('✓ Profile mapped successfully! Your device ID is linked to your email.');
      setTimeout(() => {
        handleClose();
      }, 1600);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to map profile';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);

    if (!recoverEmail.trim()) {
      setErrorMsg('Please enter your registered email.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/user/map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recover',
          email: recoverEmail.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to recover account');
      }

      // Restore original anonymousId into local storage
      setAnonymousId(data.recovered.anonymousId);
      setCurrentMappedUser({
        userName: data.recovered.userName,
        email: data.recovered.email,
      });

      setStatusMsg(`Welcome back, ${data.recovered.userName}! Your stats have been restored.`);
      setTimeout(() => {
        handleClose();
        window.location.reload();
      }, 1600);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to recover account';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        padding: '16px',
      }}
    >
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border-hover)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 24px',
          maxWidth: '500px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 48px rgba(0,0,0,0.6)',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            color: 'var(--text-muted)',
            fontSize: '1.2rem',
            padding: '4px',
          }}
        >
          ✕
        </button>

        {/* Step Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setErrorMsg(null);
              setStatusMsg(null);
              setActiveStep('info');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              background: activeStep === 'info' ? 'var(--accent)' : 'var(--bg)',
              color: 'var(--text)',
              fontWeight: 600,
              fontSize: '0.8rem',
            }}
          >
            How it Works
          </button>

          <button
            onClick={() => {
              setErrorMsg(null);
              setStatusMsg(null);
              setActiveStep('map');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              background: activeStep === 'map' ? 'var(--accent)' : 'var(--bg)',
              color: 'var(--text)',
              fontWeight: 600,
              fontSize: '0.8rem',
            }}
          >
            Map Profile
          </button>

          <button
            onClick={() => {
              setErrorMsg(null);
              setStatusMsg(null);
              setActiveStep('recover');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              background: activeStep === 'recover' ? 'var(--accent)' : 'var(--bg)',
              color: 'var(--text)',
              fontWeight: 600,
              fontSize: '0.8rem',
            }}
          >
            Recover
          </button>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="settings-feedback error" style={{ marginBottom: '16px' }}>
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="settings-feedback success" style={{ marginBottom: '16px' }}>
            {statusMsg}
          </div>
        )}

        {/* STEP 1: INFO & UNIQUE ID EXPLANATION */}
        {activeStep === 'info' && (
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>
              Welcome to ScreenTime
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Anonymous screen time tracking with private squad challenges.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              <div
                style={{
                  background: 'var(--bg)',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text)', marginBottom: '2px' }}>
                  1. Zero Passwords & Anonymous Device ID
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Your device has a unique, encrypted Anonymous ID. No registration required to start uploading.
                </div>
              </div>

              <div
                style={{
                  background: 'var(--bg)',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text)', marginBottom: '2px' }}>
                  2. Map Profile for Multi-Device Backup
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Link your Username + Email to restore stats on new phones or computers instantly.
                </div>
              </div>

              <div
                style={{
                  background: 'var(--bg)',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text)', marginBottom: '2px' }}>
                  3. 1-Month Squad Challenges
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Compete with friends. Names change every 24 hours. Full leaderboards reveal at month-end.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <button
                onClick={() => setActiveStep('recover')}
                style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'underline' }}
              >
                Recover existing account ➔
              </button>

              <button
                onClick={() => setActiveStep('map')}
                className="btn btn-primary"
              >
                Map Profile ➔
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: MAP USERNAME + EMAIL */}
        {activeStep === 'map' && (
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>
              Map Your Profile
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Link your Username & Email to your Unique Device ID.
            </p>

            {currentMappedUser && (
              <div
                style={{
                  background: '#222222',
                  border: '1px solid rgba(133, 57, 83, 0.45)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '10px 14px',
                  fontSize: '0.85rem',
                  color: '#F3F4F4',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '4px',
                }}
              >
                <span style={{ color: '#34d399', fontWeight: 700, marginRight: '4px' }}>✓</span>
                <span style={{ color: '#F3F4F4', fontWeight: 600 }}>Linked Account:</span>
                <span style={{ color: '#F3F4F4', fontWeight: 700 }}>{currentMappedUser.userName}</span>
                <span style={{ color: '#959696' }}>({currentMappedUser.email})</span>
              </div>
            )}

            <form onSubmit={handleMapSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Display Username
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul, Sam"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. alex@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-ghost"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Mapping...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STEP 3: RECOVER ACCOUNT */}
        {activeStep === 'recover' && (
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text)' }}>
              Recover Account
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Enter your registered email to restore all your past data.
            </p>

            <form onSubmit={handleRecoverSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Registered Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. alex@example.com"
                  value={recoverEmail}
                  onChange={(e) => setRecoverEmail(e.target.value)}
                  className="restore-input"
                  style={{ width: '100%' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setActiveStep('info')}
                  className="btn btn-ghost"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Recovering...' : 'Restore Account'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
