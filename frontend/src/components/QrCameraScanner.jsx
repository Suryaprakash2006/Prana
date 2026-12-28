import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff } from 'lucide-react';

export default function QrCameraScanner({ onScan, active = true }) {
  const containerIdRef = useRef(`prana-qr-${Math.random().toString(36).slice(2, 9)}`);
  const scannerRef = useRef(null);
  const isRunningRef = useRef(false);
  const onScanRef = useRef(onScan);
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    const html5QrCode = new Html5Qrcode(containerIdRef.current, { verbose: false });
    scannerRef.current = html5QrCode;

    const startScanner = async () => {
      setCameraError('');
      setStarting(true);
      try {
        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            if (!cancelled && onScanRef.current) {
              onScanRef.current(decodedText);
            }
          },
          () => {
            // Ignore per-frame decode misses
          }
        );

        if (cancelled) {
          try {
            await html5QrCode.stop();
          } catch (_) {
            // Ignore stop race on unmount
          }
          try {
            await html5QrCode.clear();
          } catch (_) {
            // Ignore clear error
          }
          return;
        }

        isRunningRef.current = true;
      } catch (err) {
        isRunningRef.current = false;
        if (!cancelled) {
          setCameraError(
            err?.message || 'Unable to access camera. Paste the QR JSON payload below instead.'
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      const inst = scannerRef.current;
      scannerRef.current = null;
      const wasRunning = isRunningRef.current;
      isRunningRef.current = false;

      if (!inst) return;

      if (wasRunning) {
        Promise.resolve()
          .then(() => inst.stop())
          .catch(() => {})
          .finally(() => {
            try {
              const res = inst.clear();
              if (res && typeof res.catch === 'function') res.catch(() => {});
            } catch (_) {
              // Ignore clear error
            }
          });
      } else {
        try {
          const res = inst.clear();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch (_) {
          // Ignore clear error
        }
      }
    };
  }, [active]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Camera className="w-3.5 h-3.5 text-prana-700" />
          {starting ? 'Starting camera…' : 'Live Camera QR Scanner'}
        </span>
        <span>HTTPS or localhost required</span>
      </div>

      <div
        id={containerIdRef.current}
        className="w-full min-h-[240px] rounded-lg overflow-hidden border border-slate-200 bg-slate-950"
      />

      {cameraError && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
          <CameraOff className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}
    </div>
  );
}
