'use client';

import { useState, useEffect } from 'react';
import { getAnonymousId, setAnonymousId } from '@/lib/anonymousId';

export default function SettingsPage() {
  const [code, setCode] = useState('');
  const [restoreCode, setRestoreCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCode(getAnonymousId());
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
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

  const handleRestore = () => {
    const trimmed = restoreCode.trim();
    setError('');
    setRestored(false);

    // Basic UUID format validation
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!trimmed) {
      setError('Please enter a recovery code');
      return;
    }

    if (!uuidPattern.test(trimmed)) {
      setError('Invalid code format. It should look like: a3f8b2c1-1234-4567-8901-abcdef123456');
      return;
    }

    setAnonymousId(trimmed);
    setCode(trimmed);
    setRestoreCode('');
    setRestored(true);
    setTimeout(() => setRestored(false), 3000);
  };

  return (
    <div className="container page">
      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">
        Manage your anonymous identity
      </p>

      {/* Recovery Code Display */}
      <div className="settings-section">
        <h2 className="settings-heading">Your Recovery Code</h2>
        <p className="settings-desc">
          Save this code to restore your data on another device or browser.
          Anyone with this code can access your data — keep it private.
        </p>
        <div className="code-display">
          <code className="code-text">{code}</code>
          <button className="btn btn-ghost" onClick={handleCopy}>
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Restore Section */}
      <div className="settings-section">
        <h2 className="settings-heading">Restore from Code</h2>
        <p className="settings-desc">
          Have a code from another device? Paste it below to reconnect to your data.
        </p>
        <div className="restore-form">
          <input
            type="text"
            className="restore-input"
            placeholder="Paste your recovery code here"
            value={restoreCode}
            onChange={(e) => {
              setRestoreCode(e.target.value);
              setError('');
              setRestored(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRestore();
            }}
          />
          <button className="btn btn-primary" onClick={handleRestore}>
            Restore
          </button>
        </div>
        {error && (
          <div className="settings-feedback error">{error}</div>
        )}
        {restored && (
          <div className="settings-feedback success">
            ✓ Identity restored. Your dashboard will now show data linked to this code.
          </div>
        )}
      </div>
    </div>
  );
}
