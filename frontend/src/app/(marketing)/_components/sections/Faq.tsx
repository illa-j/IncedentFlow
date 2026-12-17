'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { FAQ_ITEMS } from '../data/faq';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { FaqItem } from './faq/FaqItem';

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      tabIndex={-1}
      className="relative border-t border-zinc-900/70 bg-canvas py-24 outline-none sm:py-28 lg:py-32"
    >
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12">
        <div className="lg:col-span-4">
          <Reveal>
            <SectionHeading
              id="faq-heading"
              index="05"
              eyebrow="FAQ"
              title="Questions, answered."
              description="Everything you need to know before your first check. Still curious? Start free and see it live."
            />

            <Link
              href="/signup"
              prefetch={false}
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-sm text-[13px] font-medium text-indigo-300 transition-colors hover:text-indigo-200"
            >
              Create your first monitor
              <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.9} />
            </Link>
          </Reveal>
        </div>

        <Reveal delay={100} className="lg:col-span-7 lg:col-start-6">
          <ul className="border-t border-zinc-800/70">
            {FAQ_ITEMS.map((item, index) => (
              <FaqItem
                key={item.question}
                item={item}
                index={index}
                open={openIndex === index}
                onToggle={() =>
                  setOpenIndex(openIndex === index ? null : index)
                }
              />
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
