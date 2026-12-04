import type { Metadata } from 'next';
import { AccountView } from '@/modules/site/client';
import { getLook } from '@/modules/site/server';
import { t } from '@/shared/i18n/dict';

export const metadata: Metadata = { title: 'حسابي', robots: { index: false } };

export default async function AccountPage() {
  const { lang, theme } = await getLook();
  return (
    <div className="container page" style={{ maxWidth: 680 }}>
      <h1 className="page-title" style={{ marginTop: 12 }}>{t(lang).account}</h1>
      <AccountView lang={lang} theme={theme} />
    </div>
  );
}
