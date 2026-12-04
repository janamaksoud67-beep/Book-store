import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { Empty } from '@/shared/ui/Empty';

export default function NotFound() {
  return <div className="container page"><Empty icon={<SearchX aria-hidden />} title="الصفحة غير موجودة"><p>ربما حُذف هذا المتجر أو المنتج.</p><Link href="/" className="btn">العودة للرئيسية</Link></Empty></div>;
}
