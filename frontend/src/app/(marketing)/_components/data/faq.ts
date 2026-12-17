export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'What is black-box monitoring?',
    answer:
      'We call your endpoint over HTTP from outside your infrastructure, exactly like a user or API client would. There are no agents to install and no code changes to make.',
  },
  {
    question: 'How fast will I know about an outage?',
    answer:
      'Checks can run as often as every 30 seconds. A failed check is confirmed before we open an incident, so a single network blip does not wake your team.',
  },
  {
    question: 'How does incident management in Telegram work?',
    answer:
      'Every alert arrives with context and inline actions. Acknowledge or resolve an incident straight from the chat, and every action is written to the shared timeline.',
  },
  {
    question: 'Does the Status Page update automatically?',
    answer:
      'Yes. Confirmed incidents appear on your public Status Page as soon as they open, and the page returns to operational when the incident is resolved.',
  },
  {
    question: 'Do I need a credit card to start?',
    answer:
      'No. The Starter plan is free forever: 5 monitors, a public Status Page and Telegram alerts. Upgrade only when you need more.',
  },
] as const;
