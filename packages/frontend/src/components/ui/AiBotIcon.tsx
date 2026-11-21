/**
 * AiBotIcon — animated mini AI bot.
 *
 * Two size variants:
 *   "sm"  — 20 × 20 px  — used in the sidebar nav link
 *   "lg"  — 56 × 56 px  — used in the AssistantPage empty state / chat avatar
 *
 * Animation: a looping CSS keyframe that bobs up-and-down and sways
 * side-to-side — the same kind of gentle dance seen on the OPay app.
 * Respects prefers-reduced-motion by keeping the bot static.
 */

import { type SVGProps } from 'react';

interface AiBotIconProps extends SVGProps<SVGSVGElement> {
  /** "sm" renders at 20 px (sidebar), "lg" renders at 56 px (page header / avatar). */
  size?: 'sm' | 'lg';
  /** Extra className applied to the wrapper <span>. */
  wrapperClassName?: string;
}

export function AiBotIcon({ size = 'sm', wrapperClassName = '', className = '', ...rest }: AiBotIconProps) {
  const dim = size === 'lg' ? 56 : 20;

  return (
    <>
      {/* Inject keyframes once — harmless if injected multiple times */}
      <style>{`
        @keyframes ai-bot-dance {
          0%   { transform: translateY(0)    rotate(0deg);   }
          15%  { transform: translateY(-3px) rotate(-4deg);  }
          30%  { transform: translateY(-5px) rotate(0deg);   }
          45%  { transform: translateY(-3px) rotate(4deg);   }
          60%  { transform: translateY(0)    rotate(0deg);   }
          75%  { transform: translateY(1px)  rotate(-2deg);  }
          90%  { transform: translateY(0)    rotate(2deg);   }
          100% { transform: translateY(0)    rotate(0deg);   }
        }
        @media (prefers-reduced-motion: reduce) {
          .ai-bot-dance { animation: none !important; }
        }
      `}</style>

      <span
        className={`inline-flex items-center justify-center ${wrapperClassName}`}
        aria-hidden="true"
        style={{ display: 'inline-flex' }}
      >
        <svg
          viewBox="0 0 24 24"
          width={dim}
          height={dim}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`ai-bot-dance ${className}`}
          style={{
            animation: 'ai-bot-dance 1.4s ease-in-out infinite',
            transformOrigin: 'center bottom',
          }}
          {...rest}
        >
          {/* Antenna */}
          <line x1="12" y1="1.5" x2="12" y2="4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          {/* Antenna ball */}
          <circle cx="12" cy="1.2" r="1" fill="currentColor" />

          {/* Head */}
          <rect x="5.5" y="4.5" width="13" height="9" rx="3" fill="currentColor" opacity="0.9" />

          {/* Eyes */}
          <circle cx="9.5" cy="9" r="1.3" fill="white" />
          <circle cx="14.5" cy="9" r="1.3" fill="white" />
          {/* Pupils */}
          <circle cx="9.8" cy="9" r="0.6" fill="currentColor" opacity="0.8" />
          <circle cx="14.8" cy="9" r="0.6" fill="currentColor" opacity="0.8" />

          {/* Body */}
          <rect x="7.5" y="14" width="9" height="6.5" rx="2.5" fill="currentColor" opacity="0.75" />
          {/* Chest light */}
          <circle cx="12" cy="17.2" r="1" fill="white" opacity="0.6" />

          {/* Left arm */}
          <rect x="3.5" y="14.5" width="3.5" height="2.2" rx="1.1" fill="currentColor" opacity="0.7" />
          {/* Right arm */}
          <rect x="17" y="14.5" width="3.5" height="2.2" rx="1.1" fill="currentColor" opacity="0.7" />

          {/* Legs */}
          <rect x="8.5" y="21" width="2.5" height="2" rx="1" fill="currentColor" opacity="0.6" />
          <rect x="13" y="21" width="2.5" height="2" rx="1" fill="currentColor" opacity="0.6" />
        </svg>
      </span>
    </>
  );
}
