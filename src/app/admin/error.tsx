'use client';
import { CloudOff } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return <div className="admin-content"><Empty icon={<CloudOff aria-hidden />} title="تعذّر تحميل الصفحة"><p>تحقق من الاتصال ثم حاول مجدداً.</p><button className="btn" onClick={reset}>إعادة المحاولة</button></Empty></div>;
}
