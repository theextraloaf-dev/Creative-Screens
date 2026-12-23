import { Building2, CircleHelp, History, House, Images, Layers, LayoutGrid, Phone, type LucideIcon } from 'lucide-react';
import type { Kind } from '../../../content/schema.ts';

export const KIND_ICONS: Record<Kind, LucideIcon> = { services: Layers, work: Images, clients: Building2, faq: CircleHelp, home: House, settings: Phone };
export const OverviewIcon = LayoutGrid;
export const HistoryIcon = History;
