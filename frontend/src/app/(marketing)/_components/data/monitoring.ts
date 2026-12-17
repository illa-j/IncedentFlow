import {
  Activity,
  Globe2,
  Server,
  Timer,
  Webhook,
  type LucideIcon,
} from 'lucide-react';

export interface MonitoringFeature {
  readonly icon: LucideIcon;
  readonly tone: 'indigo' | 'emerald';
  readonly title: string;
  readonly description: string;
}

export const MONITORING_FEATURES: readonly MonitoringFeature[] = [
  {
    icon: Globe2,
    tone: 'indigo',
    title: 'HTTP checks on your schedule',
    description:
      'Requests leave from the IncidentFlow worker at your chosen interval, so you hear about failures even when your own app is down.',
  },
  {
    icon: Timer,
    tone: 'emerald',
    title: 'Checks as often as every 30 seconds',
    description:
      'Choose an interval from 30 seconds to 24 hours. A failed check is confirmed before an incident is opened.',
  },
  {
    icon: Activity,
    tone: 'indigo',
    title: 'More than a ping',
    description:
      'Validate HTTP status, response time and timeout settings — you decide what counts as healthy.',
  },
];

export interface MonitoringCheck {
  readonly url: string;
  readonly name: string;
  readonly code: string;
  readonly ok: boolean;
  readonly latency: string;
  readonly detail: string;
  readonly icon: LucideIcon;
}

export const MONITORING_CHECKS: readonly MonitoringCheck[] = [
  {
    url: 'api.acme.dev',
    name: 'Production API',
    code: '200 OK',
    ok: true,
    latency: '42 ms',
    detail: 'Checked 12s ago',
    icon: Server,
  },
  {
    url: 'app.acme.dev',
    name: 'Customer dashboard',
    code: '200 OK',
    ok: true,
    latency: '118 ms',
    detail: 'Checked 8s ago',
    icon: Globe2,
  },
  {
    url: 'webhooks.acme.dev',
    name: 'Webhook delivery',
    code: '503',
    ok: false,
    latency: '1.2 s',
    detail: 'Failed twice · incident opened',
    icon: Webhook,
  },
] as const;
