import 'server-only';
import type { DocumentSnapshot } from 'firebase-admin/firestore';
import { parseOrder } from '../domain/parse';

export const toOrder = (doc: DocumentSnapshot) => parseOrder(doc.id, doc.data() ?? {});
