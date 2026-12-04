import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireManagerPage } from '@/modules/identity/server';
import { getProductAdmin } from '@/modules/catalog/server';
import { ProductForm } from '@/modules/catalog/client';
import { AdminTop } from '@/modules/backoffice/client';
import { storesWithCategories } from '../_shared';

export const metadata: Metadata = { title: 'تعديل منتج' };

export default async function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const u = await requireManagerPage();
  const [product, { stores, categories }] = await Promise.all([getProductAdmin(u, (await params).productId), storesWithCategories(u)]);
  if (!product) notFound();
  return (
    <>
      <AdminTop title={product.title} back={`/admin/products?store=${product.storeId}`} />
      <div className="admin-content"><ProductForm product={product} stores={stores} categories={categories} defaultStoreId={product.storeId} isSuperAdmin={u.isSuperAdmin} /></div>
    </>
  );
}
