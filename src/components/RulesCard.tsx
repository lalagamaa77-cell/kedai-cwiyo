import React from 'react';
import { ORDER_RULES } from '../data';
import { GardenCornerVine, PondWaveDivider } from './SwanOrnaments';

export const RulesCard: React.FC = () => {
  return (
    <section
      aria-label="Rules Kedai Cwiyo"
      className="cwiyo-swan-card rounded-[28px] p-5 sm:p-8 overflow-hidden"
    >
      <GardenCornerVine
        side="left"
        className="absolute top-0 left-0 opacity-90"
      />
      <GardenCornerVine
        side="right"
        className="absolute top-0 right-0 opacity-90"
      />

      <div className="relative space-y-4">
        <div className="text-center pt-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#5e3d9e] tracking-tight flex items-center justify-center gap-2">
            <span>{ORDER_RULES.title}</span>
            <span className="text-xl sm:text-2xl cwiyo-swan-swim" aria-hidden="true">
              🦢
            </span>
          </h2>
        </div>

        <ul className="space-y-2 sm:space-y-2.5 max-w-2xl mx-auto">
          {ORDER_RULES.items.map((rule, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[13px] sm:text-[15px] font-bold text-[#4a3275] leading-snug"
            >
              <span
                aria-hidden="true"
                className="text-[#9e6de0] font-extrabold shrink-0 leading-snug"
              >
                ↳
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        <PondWaveDivider className="max-w-md mx-auto" />

        <div className="text-center space-y-2">
          <p className="text-[13px] sm:text-[15px] font-bold text-[#5e3d9e]">
            {ORDER_RULES.footerPrefix}{' '}
            <span className="italic font-display text-[#8c3168]">
              {ORDER_RULES.footerHighlight}
            </span>
          </p>
          <p className="font-display text-xs font-extrabold tracking-wide text-[#6d4ac2]">
            {ORDER_RULES.handle}
          </p>
        </div>
      </div>
    </section>
  );
};
