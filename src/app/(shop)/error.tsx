'use client';
import { CloudOff } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="container page"><Empty icon={<CloudOff aria-hidden />} title="تعذّر التحميل"><p>تحقق من الاتصال بالإنترنت ثم حاول مجدداً.</p><button className="btn" onClick={reset}>إعادة المحاولة</button></Empty></div>;
}
