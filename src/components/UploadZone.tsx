'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { getAnonymousId } from '@/lib/anonymousId';
import { parseScreenTime } from '@/lib/timeParser';
import { parseDateFromOcr } from '@/lib/dateParser';
import { formatDateToYYYYMMDD } from '@/lib/dateUtils';

export default function UploadZone() {
  const [image, setImage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(0);
  const [date, setDate] = useState<string>(
    () => formatDateToYYYYMMDD(new Date())
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [, setOcrRawText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Time Window Check (10:00 PM Rule for Today's Date)
  const [isAfter10PM, setIsAfter10PM] = useState<boolean>(true);
  const [timeUntil10PM, setTimeUntil10PM] = useState<string>('');

  const todayStr = formatDateToYYYYMMDD(new Date());
  const isTodaySelected = date === todayStr;

  useEffect(() => {
    const check10PM = () => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (currentHour >= 22) {
        setIsAfter10PM(true);
        setTimeUntil10PM('');
      } else {
        setIsAfter10PM(false);
        const hoursLeft = 21 - currentHour;
        const minsLeft = 60 - currentMinute;
        setTimeUntil10PM(`${hoursLeft}h ${minsLeft}m`);
      }
    };

    check10PM();
    const interval = setInterval(check10PM, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      setImage(dataUrl);
      setOcrStatus('loading');
      setOcrRawText('');

      try {
        const Tesseract = await import('tesseract.js');
        const worker = await Tesseract.createWorker('eng');

        const {
          data: { text },
        } = await worker.recognize(dataUrl);

        await worker.terminate();
        setOcrRawText(text);

        const parsedTime = parseScreenTime(text);
        const parsedDate = parseDateFromOcr(text);

        if (parsedDate) {
          const today = formatDateToYYYYMMDD(new Date());
          setDate(parsedDate > today ? today : parsedDate);
        }

        if (parsedTime) {
          setHours(parsedTime.hours);
          setMinutes(parsedTime.minutes);
          setOcrStatus('success');
        } else {
          setOcrStatus('error');
        }
      } catch (err) {
        console.error('OCR error:', err);
        setOcrStatus('error');
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleSubmit = async () => {
    // 10:00 PM restriction check for today's submissions
    if (isTodaySelected && !isAfter10PM) {
      alert("Today's upload opens after 10:00 PM so you can log your full day's usage.");
      return;
    }

    setSubmitting(true);
    try {
      const anonymousId = getAnonymousId();
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anonymousId,
          hours,
          minutes,
          date,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } catch (err) {
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setOcrStatus('idle');
    setHours(0);
    setMinutes(0);
    setDate(formatDateToYYYYMMDD(new Date()));
    setSubmitted(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isFutureDate = date > todayStr;

  const isUploadDisabled =
    submitting ||
    (hours === 0 && minutes === 0) ||
    isFutureDate ||
    (isTodaySelected && !isAfter10PM);

  if (submitted) {
    return (
      <div className="success-message animate-in">
        <div className="success-icon">✓</div>
        <h2 className="success-title">Saved Successfully</h2>
        <p className="success-sub">
          {hours}h {minutes}m recorded for {date}
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleReset}>
            Upload Another
          </button>
          <a href="/dashboard" className="btn btn-secondary">
            View Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* 10:00 PM Window Notice Banner */}
      {!isAfter10PM && !isFutureDate && (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--accent-border)',
            borderRadius: 'var(--radius)',
            padding: '14px 18px',
            marginBottom: '20px',
            fontSize: '0.85rem',
            color: 'var(--text)',
          }}
        >
          <div>
            <strong style={{ color: 'var(--text)' }}>Daily 10:00 PM Upload Rule:</strong>{' '}
            Today&apos;s screen time can only be submitted after <strong>10:00 PM</strong> so you record your full day&apos;s usage.
            {timeUntil10PM && <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>({timeUntil10PM} remaining)</span>}
          </div>
        </div>
      )}

      {!image ? (
        <div
          className={`upload-zone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <p className="upload-zone-text">
            Drop your screen time screenshot here
          </p>
          <p className="upload-zone-hint">or tap to browse · PNG, JPG</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      ) : (
        <div className="animate-in">
          <div className="preview-section">
            <div className="preview-image-wrapper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="Screenshot preview" className="preview-image" />
            </div>

            <div className="preview-form">
              {ocrStatus === 'loading' && (
                <div className="ocr-status loading">
                  <div className="spinner" />
                  Extracting screen time from screenshot…
                </div>
              )}
              {ocrStatus === 'error' && (
                <div className="ocr-status error">
                  Could not auto-extract time — please enter manually below
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Screen Time Extracted</label>
                <div className="time-inputs">
                  <div className="time-input-group">
                    <input
                      type="number"
                      className="time-input"
                      value={hours}
                      onChange={(e) =>
                        setHours(
                          Math.max(0, Math.min(24, parseInt(e.target.value) || 0))
                        )
                      }
                      min="0"
                      max="24"
                    />
                    <span className="time-input-label">hours</span>
                  </div>
                  <div className="time-input-group">
                    <input
                      type="number"
                      className="time-input"
                      value={minutes}
                      onChange={(e) =>
                        setMinutes(
                          Math.max(
                            0,
                            Math.min(59, parseInt(e.target.value) || 0)
                          )
                        )
                      }
                      min="0"
                      max="59"
                    />
                    <span className="time-input-label">mins</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="date-input"
                  value={date}
                  max={todayStr}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              {isFutureDate && (
                <div
                  style={{
                    background: 'var(--error-bg)',
                    border: '1px solid rgba(248, 113, 113, 0.3)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 14px',
                    fontSize: '0.8rem',
                    color: 'var(--error)',
                    marginBottom: '16px',
                  }}
                >
                  Future dates are blocked. You cannot submit screen time in advance.
                </div>
              )}

              {isTodaySelected && !isAfter10PM && !isFutureDate && (
                <div
                  style={{
                    background: 'var(--accent-bg)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 14px',
                    fontSize: '0.8rem',
                    color: 'var(--text)',
                    marginBottom: '16px',
                  }}
                >
                  Today&apos;s upload window unlocks at 10:00 PM tonight ({timeUntil10PM} remaining). You can still submit previous days anytime.
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleSubmit}
                  disabled={isUploadDisabled}
                  style={{ flex: 1 }}
                >
                  {submitting
                    ? 'Saving…'
                    : isFutureDate
                    ? 'Future Dates Blocked'
                    : isTodaySelected && !isAfter10PM
                    ? 'Unlocks at 10:00 PM'
                    : 'Save Screen Time'}
                </button>
                <button className="btn btn-ghost" onClick={handleReset}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
