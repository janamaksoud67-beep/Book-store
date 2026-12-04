import type { Metadata } from 'next';
import { MessageCircle, MapPin, Clock } from 'lucide-react';
import { getLook, getSiteContent } from '@/modules/site/server';
import { ContactForm } from './ContactForm';

export const metadata: Metadata = { title: 'تواصل معنا', description: 'تواصل مع إدارة فيحاء عبر واتساب أو أرسل رسالة مباشرة.' };

export default async function ContactPage() {
  const [{ lang }, c] = await Promise.all([getLook(), getSiteContent()]);
  const t = (k: string) => c.t(k, lang);
  const wa = t('contact.whatsapp').replace(/\D/g, '');
  return (
    <div className="container page" style={{ maxWidth: 1000 }}>
      <h1 className="page-title" style={{ marginTop: 12 }}>{t('contact.title')}</h1>
      <p className="muted" style={{ marginBottom: 20 }}>{t('contact.sub')}</p>
      <div className="contact-grid">
        <div className="stack">
          <a className="feature" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
            <span className="ic"><MessageCircle aria-hidden /></span><h3>{lang === 'en' ? 'Message us on WhatsApp' : 'راسلنا على واتساب'}</h3><p className="muted num">+{wa}</p>
          </a>
          <div className="feature"><span className="ic"><MapPin aria-hidden /></span><h3>{t('contact.areaTitle')}</h3><p className="muted">{t('contact.areaText')}</p></div>
          <div className="feature"><span className="ic"><Clock aria-hidden /></span><h3>{t('contact.timeTitle')}</h3><p className="muted">{t('contact.timeText')}</p></div>
        </div>
        <ContactForm lang={lang} />
      </div>
    </div>
  );
}
