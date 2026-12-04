'use client';
import { useId, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useToast } from '@/shared/ui/Toast';
import { Img } from '@/shared/ui/Img';
import { uploadImageAction } from '../../server/actions';
import { compressImage } from './compress';

/** Multi-image uploader: each file is compressed client-side, then uploaded via a server action (→ WebP in Storage). */
export function ImageUploader({ value, onChange, max = 8, folder = 'products', label = 'الصور' }: {
  value: string[]; onChange: (v: string[]) => void; max?: number; folder?: 'products' | 'stores' | 'global'; label?: string;
}) {
  const id = useId();
  const toast = useToast();
  const [uploading, setUploading] = useState(0);

  const onFiles = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, Math.max(0, max - value.length));
    if (!list.length) return;
    setUploading(n => n + list.length);
    let acc = value;
    for (const f of list) {
      const fd = new FormData();
      fd.set('folder', folder);
      fd.set('file', await compressImage(f));
      const r = await uploadImageAction(fd);
      setUploading(n => n - 1);
      if (r.ok) { acc = [...acc, r.data]; onChange(acc); } else toast(r.error, 'error');
    }
  };

  return (
    <div className="uploader">
      <span className="label">{label} <span className="hint">({value.length}/{max})</span></span>
      <div className="uploader-grid">
        {value.map((src, i) => (
          <div className="up-item" key={src.slice(0, 80) + i}>
            <Img src={src} alt="" sizes="120px" />
            {i === 0 && max > 1 && <span className="pill pill--primary first">الرئيسية</span>}
            <button type="button" className="rm" aria-label="حذف الصورة" onClick={() => onChange(value.filter((_, j) => j !== i))}><X /></button>
          </div>
        ))}
        {Array.from({ length: uploading }, (_, i) => <div className="up-item loading" key={`u${i}`}><span className="spin" aria-label="جارٍ الرفع" /></div>)}
        {value.length + uploading < max && (
          <label className="up-add" htmlFor={id}>
            <ImagePlus aria-hidden /> إضافة
            <input id={id} type="file" accept="image/*" multiple={max > 1} hidden onChange={e => { onFiles(e.target.files); e.target.value = ''; }} />
          </label>
        )}
      </div>
    </div>
  );
}
