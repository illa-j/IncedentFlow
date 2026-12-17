import { BarChart3, Globe2, RefreshCw } from 'lucide-react';
import type { FeaturePoint } from '../ui/FeaturePointItem';

export type StatusBarState = 'ok' | 'down';

export interface StatusComponent {
  readonly name: string;
  readonly bars: readonly StatusBarState[];
}

const ALL_OK: readonly StatusBarState[] = Array.from(
  { length: 56 },
  () => 'ok' as const,
);

const WEBHOOK_HISTORY: readonly StatusBarState[] = ALL_OK.map((state, index) =>
  index === 52 || index === 53 ? 'down' : state,
);

export const STATUS_COMPONENTS: readonly StatusComponent[] = [
  { name: 'API', bars: ALL_OK },
  { name: 'Dashboard', bars: ALL_OK },
  { name: 'Webhooks', bars: WEBHOOK_HISTORY },
  { name: 'Notifications', bars: ALL_OK },
];

export const STATUS_POINTS: readonly FeaturePoint[] = [
  {
    icon: RefreshCw,
    tone: 'emerald',
    title: 'Always in sync',
    description:
      'Opens when a confirmed incident starts and clears when the incident is resolved.',
  },
  {
    icon: BarChart3,
    tone: 'indigo',
    title: 'Trust in every row',
    description:
      '24-hour and 90-day uptime metrics plus a readable incident history your customers can scan in seconds.',
  },
  {
    icon: Globe2,
    tone: 'indigo',
    title: 'One public link',
    description:
      'Publish a read-only Status Page at /status/<slug> with your monitors and active incidents.',
  },
];
