'use client';

import { useState, useEffect } from 'react';
import { getAnonymousId, setAnonymousId } from '@/lib/anonymousId';

export default function SettingsPage() {
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  // Mapped user profile state
  const [mappedUser, setMappedUser] = useState<{ userName: string; email: string } | null>(null);
  const [userNameInput, setUserNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [mapSuccess, setMapSuccess] = useState('');
  const [mapError, setMapError] = useState('');
  const [mappingSubmitting, setMappingSubmitting] = useState(false);

  // Email recovery state
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverSuccess, setRecoverSuccess] = useState('');
  const [recoverError, setRecoverError] = useState('');
  const [recoverSubmitting, setRecoverSubmitting] = useState(false);

  // Code restore state
  const [restoreCode, setRestoreCode] = useState('');
  const [codeRestored, setCodeRestored] = useState(false);
  const [codeError, setCodeError] = useState('');

  const fetchUserMapping = async (anonId: string) => {
    try {
      if (!anonId) return;
      const res = await fetch(`/api/user/map?anonymousId=${encodeURIComponent(anonId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.mapped && data.user) {
          setMappedUser(data.user);
          setUserNameInput(data.user.userName);
          setEmailInput(data.user.email);
        }
      }
    } catch (err) {
      console.error('Failed to fetch user mapping:', err);
    }
  };

  useEffect(() => {
    const currentId = getAnonymousId();
    setCode(currentId);
    fetchUserMapping(currentId);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Handle Username + Email Profile Mapping
  const handleMapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMapError('');
    setMapSuccess('');

    if (!userNameInput.trim() || !emailInput.trim()) {
      setMapError('Please enter both Username and Email.');
      return;
    }

    try {
      setMappingSubmitting(true);
      const anonId = getAnonymousId();
      const res = await fetch('/api/user/map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'map',
          anonymousId: anonId,
          userName: userNameInput.trim(),
          email: emailInput.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile mapping');
      }

      setMappedUser(data.user);
      setMapSuccess('✓ Username & Email linked to your device ID successfully!');
      setTimeout(() => setMapSuccess(''), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save profile mapping';
      setMapError(msg);
    } finally {
      setMappingSubmitting(false);
    }
  };

  // Handle Account Recovery by Registered Email
  const handleEmailRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoverError('');
    setRecoverSuccess('');

    if (!recoverEmail.trim()) {
      setRecoverError('Please enter your registered email address.');
      return;
    }

    try {
      setRecoverSubmitting(true);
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
        throw new Error(data.error || 'Account recovery failed');
      }

      // Restore recovered anonymous ID into device local storage
      setAnonymousId(data.recovered.anonymousId);
      setCode(data.recovered.anonymousId);
      setMappedUser({
        userName: data.recovered.userName,
        email: data.recovered.email,
      });

      setRecoverEmail('');
      setRecoverSuccess(
        `Welcome back, ${data.recovered.userName}! Your device is now connected. Refreshing your data...`
      );

      // Auto-reload after 1.5 seconds to refresh entire app state
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Account recovery failed';
      setRecoverError(msg);
    } finally {
      setRecoverSubmitting(false);
    }
  };

  // Handle Restore via raw Device UUID Code
  const handleCodeRestore = () => {
    const trimmed = restoreCode.trim();
    setCodeError('');
    setCodeRestored(false);

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!trimmed) {
      setCodeError('Please enter a recovery code');
      return;
    }

    if (!uuidPattern.test(trimmed)) {
      setCodeError(
        'Invalid code format. It should look like: a3f8b2c1-1234-4567-8901-abcdef123456'
      );
      return;
    }

    setAnonymousId(trimmed);
    setCode(trimmed);
    fetchUserMapping(trimmed);
    setRestoreCode('');
    setCodeRestored(true);
    setTimeout(() => setCodeRestored(false), 4000);
  };

  return (
    <div className="container page">
      <h1 className="page-title">Account & Settings</h1>
      <p className="page-subtitle">
        Manage your profile mapping, recover accounts across devices, and check your unique device ID.
      </p>

      {/* SECTION 1: USERNAME + EMAIL PROFILE MAPPING */}
      <div className="settings-section">
        <h2 className="settings-heading">
          Username & Email Mapping
        </h2>
        <p className="settings-desc">
          Link your Username & Email to your Unique Device ID. This allows you to unmask your name in squad challenges and recover your stats on any new phone or computer.
        </p>

        {mappedUser && (
          <div
            style={{
              background: '#222222',
              border: '1px solid rgba(133, 57, 83, 0.45)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px 16px',
              fontSize: '0.9rem',
              color: '#F3F4F4',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '4px',
            }}
          >
            <span style={{ color: '#34d399', fontWeight: 700, marginRight: '4px' }}>✓</span>
            <span style={{ color: '#F3F4F4', fontWeight: 600 }}>Linked Account:</span>
            <span style={{ color: '#F3F4F4', fontWeight: 700 }}>{mappedUser.userName}</span>
            <span style={{ color: '#959696' }}>({mappedUser.email})</span>
          </div>
        )}

        <form onSubmit={handleMapSubmit} style={{ display: 'grid', gap: '14px', maxWidth: '480px', width: '100%' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Username
            </label>
            <input
              type="text"
              placeholder="e.g. Rahul"
              value={userNameInput}
              onChange={(e) => setUserNameInput(e.target.value)}
              className="restore-input"
              style={{ width: '100%' }}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Email Address
            </label>
            <input
              type="email"
              placeholder="e.g. alex@example.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="restore-input"
              style={{ width: '100%' }}
              required
            />
          </div>

          <button
            type="submit"
            disabled={mappingSubmitting}
            className="btn btn-primary"
            style={{ width: '100%', maxWidth: '240px' }}
          >
            {mappingSubmitting ? 'Saving...' : 'Save Profile Mapping'}
          </button>

          {mapError && <div className="settings-feedback error">{mapError}</div>}
          {mapSuccess && <div className="settings-feedback success">{mapSuccess}</div>}
        </form>
      </div>

      {/* SECTION 2: ACCOUNT RECOVERY BY REGISTERED EMAIL */}
      <div className="settings-section">
        <h2 className="settings-heading">
          Account Recovery (By Email)
        </h2>
        <p className="settings-desc">
          Switched devices, got a new phone, or cleared browser data? Enter your registered email address below to reconnect to all your past screen time records and squad rooms.
        </p>

        <form onSubmit={handleEmailRecover} style={{ display: 'grid', gap: '14px', maxWidth: '480px', width: '100%' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
              Your Registered Email
            </label>
            <div className="restore-form" style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
              <input
                type="email"
                placeholder="e.g. alex@example.com"
                value={recoverEmail}
                onChange={(e) => setRecoverEmail(e.target.value)}
                className="restore-input"
                style={{ width: '100%' }}
                required
              />
              <button
                type="submit"
                disabled={recoverSubmitting}
                className="btn btn-primary"
                style={{ width: '100%', maxWidth: '240px' }}
              >
                {recoverSubmitting ? 'Recovering...' : 'Recover Account'}
              </button>
            </div>
          </div>

          {recoverError && <div className="settings-feedback error">{recoverError}</div>}
          {recoverSuccess && <div className="settings-feedback success">{recoverSuccess}</div>}
        </form>
      </div>

      {/* SECTION 3: RAW DEVICE UNIQUE RECOVERY CODE */}
      <div className="settings-section">
        <h2 className="settings-heading">
          Raw Device Unique ID
        </h2>
        <p className="settings-desc">
          Your device's low-level anonymous unique ID stored in browser memory. Keep it private.
        </p>
        <div className="code-display" style={{ marginBottom: '18px', width: '100%', maxWidth: '480px' }}>
          <code className="code-text">{code}</code>
          <button className="btn btn-secondary" onClick={handleCopy} style={{ padding: '6px 12px', fontSize: '0.8rem', flexShrink: 0 }}>
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        </div>

        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text)' }}>Restore via Raw Code</h3>
        <div className="restore-form" style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '480px' }}>
          <input
            type="text"
            className="restore-input"
            placeholder="Paste raw recovery UUID code here"
            value={restoreCode}
            onChange={(e) => {
              setRestoreCode(e.target.value);
              setCodeError('');
              setCodeRestored(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCodeRestore();
            }}
            style={{ width: '100%' }}
          />
          <button className="btn btn-secondary" onClick={handleCodeRestore} style={{ width: '100%', maxWidth: '240px' }}>
            Restore Code
          </button>
        </div>
        {codeError && <div className="settings-feedback error">{codeError}</div>}
        {codeRestored && (
          <div className="settings-feedback success">
            ✓ Identity restored via raw code. Your dashboard and stats are reconnected!
          </div>
        )}
      </div>
    </div>
  );
}
