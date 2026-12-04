import type { Metadata } from 'next';
import { requireAdminPage } from '@/modules/identity/server';
import { getActiveTheme } from '@/modules/site/server';
import { ThemesManager } from '@/modules/site/client';
import { AdminTop } from '@/modules/backoffice/client';

export const metadata: Metadata = { title: 'ثيمات المنصة' };

export default async function SettingsPage() {
  await requireAdminPage();
  const { theme, themes, cfg } = await getActiveTheme();
  return (
    <>
      <AdminTop title="ثيمات وألوان المنصة" />
      <div className="admin-content"><ThemesManager themes={themes} config={cfg} activeId={theme.id} /></div>
    </>
  );
}
