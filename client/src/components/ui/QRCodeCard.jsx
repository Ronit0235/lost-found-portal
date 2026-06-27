import { useEffect, useRef, useState } from 'react';
import notify from '../../utils/notify';

export default function QRCodeCard({ itemId, itemTitle }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  const url = `${window.location.origin}/items/${itemId}`;

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      try {
        // Dynamic import so qrcode is only loaded when needed
        const QRCode = await import('qrcode');
        if (cancelled || !canvasRef.current) return;

        await QRCode.default.toCanvas(canvasRef.current, url, {
          width: 180,
          margin: 2,
          color: {
            dark:  '#f5f0eb',
            light: '#1a1714',
          },
          errorCorrectionLevel: 'M',
        });
        setReady(true);
      } catch (err) {
        console.error('QR generation failed:', err);
      }
    };

    generate();
    return () => { cancelled = true; };
  }, [url]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `findit-${itemId}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    notify.success('QR code downloaded!');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify.success('Link copied to clipboard!');
    } catch {
      notify.error('Failed to copy');
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* QR Canvas */}
      <div className="p-3 bg-[var(--bg)] rounded-2xl border border-[var(--border-md)] inline-flex">
        <canvas
          ref={canvasRef}
          className={`rounded-xl transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
          style={{ imageRendering: 'pixelated' }}
        />
        {!ready && (
          <div className="w-[180px] h-[180px] flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-[var(--border-md)] border-t-brand-500 rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* URL display */}
      <div className="w-full bg-[var(--bg-raised)] border border-[var(--border)] rounded-xl px-3 py-2">
        <p className="text-2xs text-[var(--text-3)] mb-0.5 uppercase tracking-wide">Shareable link</p>
        <p className="text-xs text-brand-400 truncate font-mono">{url}</p>
      </div>

      {/* Actions */}
      <div className="flex gap-2 w-full">
        <button onClick={handleCopy} className="btn-md btn-surface flex-1 text-xs">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/>
          </svg>
          Copy Link
        </button>
        <button onClick={handleDownload} disabled={!ready} className="btn-md btn-brand flex-1 text-xs">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
          </svg>
          Download QR
        </button>
      </div>

      <p className="text-2xs text-[var(--text-3)] text-center">
        Scan to view this item, or share the link anywhere
      </p>
    </div>
  );
}
