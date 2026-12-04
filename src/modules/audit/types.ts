export type AuditAction = 'create' | 'update' | 'delete' | 'restore';
export type AuditEntity = 'store' | 'item' | 'order' | 'message' | 'global' | 'config';

export interface AuditEntry {
  id: string;
  action: AuditAction;
  entityType: AuditEntity;
  entityId: string;
  title: string;
  storeId: string;
  actor: string;
  actorUid: string;
  ts: number;
  hasSnapshot: boolean;
}

export const ACTION_LABEL: Record<AuditAction, string> = { create: 'إضافة', update: 'تعديل', delete: 'حذف', restore: 'استعادة' };
export const ENTITY_LABEL: Record<AuditEntity, string> = { store: 'متجر', item: 'منتج', order: 'طلب', message: 'رسالة', global: 'غلوبال', config: 'إعدادات' };
