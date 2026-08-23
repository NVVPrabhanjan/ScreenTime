'use client';

import { useState, useRef, useCallback } from 'react';
import { getAnonymousId } from '@/lib/anonymousId';
import { parseScreenTime } from '@/lib/timeParser';
import { parseDateFromOcr } from '@/lib/dateParser';

export default function UploadZone() {
  const [image, setImage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(0);
  const [date, setDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ocrRawText, setOcrRawText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

        // Log raw OCR for debugging
        console.log('=== OCR Raw Text ===');
        console.log(text);
        console.log('====================');
        setOcrRawText(text);

        const parsedTime = parseScreenTime(text);
        const parsedDate = parseDateFromOcr(text);

        if (parsedDate) {
          setDate(parsedDate);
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
    setSubmitting(true);
    try {
      const anonymousId = getAnonymousId();
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anonymousId, hours, minutes, date }),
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
    setDate(new Date().toISOString().split('T')[0]);
    setSubmitted(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (submitted) {
    return (
      <div className="success-message animate-in">
        <div className="success-icon">✓</div>
        <h2 className="success-title">Saved</h2>
        <p className="success-sub">
          {hours}h {minutes}m recorded for {date}
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={handleReset}>
            Upload Another
          </button>
          <a href="/dashboard" className="btn btn-ghost">
            Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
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
          <div className="upload-zone-icon">📱</div>
          <p className="upload-zone-text">
            Drop your screen time screenshot here
          </p>
          <p className="upload-zone-hint">or click to browse · PNG, JPG</p>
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
              <img src={image} alt="Screenshot" className="preview-image" />
            </div>

            <div className="preview-form">
              {ocrStatus === 'loading' && (
                <div className="ocr-status loading">
                  <div className="spinner" />
                  Extracting time from image…
                </div>
              )}
              {ocrStatus === 'error' && (
                <div className="ocr-status error">
                  Could not extract time — enter manually
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Screen Time</label>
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
                    <span className="time-input-label">min</span>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="date-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleSubmit}
                  disabled={submitting || (hours === 0 && minutes === 0)}
                >
                  {submitting ? 'Saving…' : 'Save'}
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
