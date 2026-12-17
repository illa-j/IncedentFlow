import { Plus } from 'lucide-react';
import type { FaqItem as FaqItemData } from '../../data/faq';
import { cx } from '@/shared/lib/cx';

interface FaqItemProps {
  readonly item: FaqItemData;
  readonly index: number;
  readonly open: boolean;
  readonly onToggle: () => void;
}

export function FaqItem({ item, index, open, onToggle }: FaqItemProps) {
  const panelId = `faq-panel-${index}`;
  const triggerId = `faq-trigger-${index}`;

  return (
    <li className="border-b border-zinc-800/70">
      <h3>
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="focus-ring flex w-full items-center justify-between gap-6 rounded-lg py-5 text-left text-[15px] font-medium tracking-[-0.01em] text-zinc-100 transition-colors hover:text-white"
        >
          <span>{item.question}</span>
          <span
            aria-hidden="true"
            className={cx(
              'grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors duration-200',
              open
                ? 'border-indigo-400/30 bg-indigo-500/[0.12] text-indigo-200'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-300',
            )}
          >
            <Plus
              size={13}
              strokeWidth={1.9}
              className={cx(
                'transition-transform duration-200',
                open && 'rotate-45',
              )}
            />
          </span>
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className="pb-5 pr-10"
      >
        <p className="max-w-[38rem] text-[13.5px] leading-6 text-zinc-400">
          {item.answer}
        </p>
      </div>
    </li>
  );
}
