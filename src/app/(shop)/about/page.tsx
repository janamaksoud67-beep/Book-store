import type { Metadata } from 'next';
import Link from 'next/link';
import { Store, Truck, ShieldCheck, MessageCircle } from 'lucide-react';
import { getAllPublicProducts, getPublicStores } from '@/modules/catalog/server';
import { getLook, getSiteContent } from '@/modules/site/server';
import { CountUp } from '@/shared/ui/CountUp';

export const metadata: Metadata = { title: 'من نحن', description: 'فيحاء منصة رقمية تجمع متاجر طرابلس في مكان واحد: اطلب مباشرة من المتجر واستلم بتوصيل سريع.' };

export default async function AboutPage() {
  const [{ lang }, c, stores, products] = await Promise.all([getLook(), getSiteContent(), getPublicStores(), getAllPublicProducts()]);
  const t = (k: string) => c.t(k, lang);
  const features = [Store, Truck, ShieldCheck].map((Icon, i) => ({ Icon, title: t(`about.f${i + 1}.title`), text: t(`about.f${i + 1}.text`) })).filter(f => f.title);
  return (
    <div className="container page" style={{ maxWidth: 1000 }}>
      <section className="about-hero">
        <span className="ablaq-mark" aria-hidden />
        <h1 className="page-title">{t('about.title')}</h1>
        <p className="about-lead selectable">{t('about.lead')}</p>
      </section>
      {c.on('about.showStats') && (
        <section className="section stats">
          <div className="stat"><b><CountUp to={stores.length} /></b>{lang === 'en' ? 'stores' : 'متجر'}</div>
          <div className="stat"><b><CountUp to={products.length} /></b>{lang === 'en' ? 'products' : 'منتج'}</div>
          <div className="stat"><b>{t('about.cityValue')}</b>{t('about.cityLabel')}</div>
        </section>
      )}
      <section className="section prose selectable">{['about.body1', 'about.body2'].map(k => t(k)).filter(Boolean).map(p => <p key={p}>{p}</p>)}</section>
      {c.on('about.showFeatures') && features.length > 0 && (
        <section className="section features">
          {features.map(({ Icon, title, text }) => <div className="feature" key={title}><span className="ic"><Icon aria-hidden /></span><h3>{title}</h3><p className="muted">{text}</p></div>)}
        </section>
      )}
      <section className="card card-pad row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 19 }}>{t('about.join')}</h2>
        <Link href="/contact" className="btn"><MessageCircle aria-hidden /> {t('about.cta')}</Link>
      </section>
    </div>
  );
}
