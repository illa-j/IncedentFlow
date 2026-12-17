import { Bell, CheckCheck, ListChecks } from 'lucide-react';
import type { FeaturePoint } from '../ui/FeaturePointItem';

export const INCIDENT_WORKFLOW_POINTS: readonly FeaturePoint[] = [
  {
    icon: Bell,
    tone: 'indigo',
    title: 'Rich alerts',
    description: 'What broke, where and since when — all in the first message.',
  },
  {
    icon: CheckCheck,
    tone: 'emerald',
    title: 'One-tap actions',
    description:
      'Acknowledge or resolve an incident without opening a dashboard or switching tabs.',
  },
  {
    icon: ListChecks,
    tone: 'indigo',
    title: 'Shared timeline',
    description:
      'Every action lands in the incident timeline, and the public Status Page reflects the current status automatically.',
  },
];
