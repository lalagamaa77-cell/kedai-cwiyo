import React from 'react';
import { ORDER_RULES } from '../data';

export const RulesCard: React.FC = () => {
  return (
    <section
      aria-label="Rules Kedai Cwiyo"
      className="rounded-[28px] bg-gradient-to-b from-[#a86a3a] via-[#8f552b] to-[#7c4722] p-2.5 sm:p-3.5 shadow-[0_10px_28px_rgba(92,50,18,0.22)] border-2 border-[#5e3416]"
    >
      <div className="relative rounded-[20px] bg-gradient-to-br from-[#fff5cf] via-[#ffebb3] to-[#f7d894] border-2 border-[#d4a559] px-5 sm:px-8 py-6 sm:py-7 shadow-inner space-y-4">
        {/* Decorative wooden pinheads matching the rules board */}
        <span
          aria-hidden="true"
          className="absolute top-3 left-4 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#e2e8f0] to-[#94a3b8] border border-[#64748b] shadow-sm"
        />
        <span
          aria-hidden="true"
          className="absolute top-3 right-4 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#e2e8f0] to-[#94a3b8] border border-[#64748b] shadow-sm"
        />

        <div className="text-center pt-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#6e3fa3] tracking-tight drop-shadow-[0_2px_0_rgba(255,255,255,0.95)]">
            {ORDER_RULES.title}
          </h2>
        </div>

        <ul className="space-y-2 sm:space-y-2.5 max-w-2xl mx-auto">
          {ORDER_RULES.items.map((rule, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[13px] sm:text-[15px] font-bold text-[#6b3fa0] leading-snug"
            >
              <span
                aria-hidden="true"
                className="text-[#a46326] font-extrabold shrink-0 leading-snug"
              >
                ↳
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-dashed border-[#d4a559] text-center space-y-2">
          <p className="text-[13px] sm:text-[15px] font-bold text-[#6e3fa3]">
            {ORDER_RULES.footerPrefix}{' '}
            <span className="italic font-display text-[#5c2f8f]">
              {ORDER_RULES.footerHighlight}
            </span>{' '}
            <span aria-hidden="true">✨🌷✨</span>
          </p>
          <span className="inline-block px-3.5 py-1 rounded-xl bg-white/80 border border-[#e3d2fb] font-display text-xs font-extrabold tracking-wide text-[#6b3fa0]">
            {ORDER_RULES.handle}
          </span>
        </div>
      </div>
    </section>
  );
};
