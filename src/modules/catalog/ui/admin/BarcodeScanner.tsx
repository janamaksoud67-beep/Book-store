'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, X } from 'lucide-react';

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'code_93', 'codabar', 'itf', 'qr_code'];

function nativeDetector(): Detector | null {
  const BD = (globalThis as unknown as { BarcodeDetector?: new (o?: object) => Detector }).BarcodeDetector;
  if (!BD) return null;
  try { return new BD({ formats: FORMATS }); } catch { return new BD(); }
}

/** Camera / image barcode reader. Native BarcodeDetector when available, ZXing (lazy-loaded) otherwise. */
export function BarcodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null, raf = 0, stopped = false, last = 0;
    let zxingStop: (() => void) | null = null;
    (async () => {
      setStatus('جارٍ تشغيل الكاميرا…');
      try {
        const det = nativeDetector();
        if (!det) {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          const reader = new BrowserMultiFormatReader();
          const ctrl = await reader.decodeFromVideoDevice(undefined, video.current!, res => { if (res && !stopped) { stopped = true; onCode(res.getText()); setOpen(false); } });
          zxingStop = () => ctrl.stop();
          setStatus('وجّه الكاميرا نحو الباركود…');
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (stopped) return;
        video.current!.srcObject = stream;
        await video.current!.play();
        setStatus('وجّه الكاميرا نحو الباركود…');
        const tick = async (now: number) => {
          if (stopped) return;
          if (now - last > 180 && video.current!.readyState >= 2) {
            last = now;
            const codes = await det.detect(video.current!).catch(() => []);
            if (codes[0]?.rawValue) { stopped = true; onCode(codes[0].rawValue); setOpen(false); return; }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        setStatus('تعذّر فتح الكاميرا. اسمح بالوصول للكاميرا أو استخدم صورة.');
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); zxingStop?.(); };
  }, [open, onCode]);

  const fromImage = async (f?: File) => {
    if (!f) return;
    try {
      const det = nativeDetector();
      if (det) {
        const codes = await det.detect(await createImageBitmap(f));
        if (codes[0]?.rawValue) return onCode(codes[0].rawValue);
      }
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      const url = URL.createObjectURL(f);
      try { onCode((await new BrowserMultiFormatReader().decodeFromImageUrl(url)).getText()); } finally { URL.revokeObjectURL(url); }
    } catch {
      setStatus('لم يتم التعرف على باركود واضح في الصورة.');
    }
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(o => !o)}>{open ? <><X aria-hidden /> إيقاف</> : <><Camera aria-hidden /> قراءة بالكاميرا</>}</button>
        <label className="btn btn--ghost btn--sm"><ImageUp aria-hidden /> من صورة<input type="file" accept="image/*" hidden onChange={e => { fromImage(e.target.files?.[0]); e.target.value = ''; }} /></label>
      </div>
      {open && <video ref={video} className="scan-video" playsInline muted />}
      {status && <span className="hint" role="status">{status}</span>}
    </div>
  );
}
