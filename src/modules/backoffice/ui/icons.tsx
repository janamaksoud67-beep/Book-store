import { ClipboardList, History, Store, Package, FileSpreadsheet, Globe, Mail, ScrollText, Settings, FileText } from 'lucide-react';
import type { NavIcon } from '../nav';

const MAP = { orders: ClipboardList, history: History, stores: Store, products: Package, import: FileSpreadsheet, global: Globe, messages: Mail, audit: ScrollText, settings: Settings, content: FileText } as const;
export function NavGlyph({ name }: { name: NavIcon }) { const I = MAP[name]; return <I aria-hidden />; }
