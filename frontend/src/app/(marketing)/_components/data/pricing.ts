export type PlanId = 'starter' | 'pro' | 'team';

export interface PricingPlan {
  readonly id: PlanId;
  readonly name: string;
  readonly price: string;
  readonly cadence: string;
  readonly blurb: string;
  readonly features: readonly string[];
  readonly ctaLabel: string;
  readonly featured?: boolean;
}

export const PRICING_PLANS: readonly PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: '0',
    cadence: 'forever',
    blurb: 'For side projects and your first monitors.',
    features: [
      '5 monitors',
      '1 public Status Page',
      'Check intervals from 30 seconds',
      'Telegram incident alerts',
      '30-day raw check history',
    ],
    ctaLabel: 'Start with Starter',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '190',
    cadence: 'Stars / 30 days',
    blurb: 'For teams running production services.',
    features: [
      '25 monitors',
      '5 public Status Pages',
      'Check intervals from 30 seconds',
      'Telegram incident alerts',
      '30-day raw + 400-day hourly history',
    ],
    ctaLabel: 'Get Pro in Telegram',
    featured: true,
  },
  {
    id: 'team',
    name: 'Team',
    price: '490',
    cadence: 'Stars / 30 days',
    blurb: 'For agencies and larger engineering teams.',
    features: [
      '100 monitors',
      '20 public Status Pages',
      'Check intervals from 30 seconds',
      'Telegram incident alerts',
      '30-day raw + 400-day hourly history',
    ],
    ctaLabel: 'Get Team in Telegram',
  },
] as const;
