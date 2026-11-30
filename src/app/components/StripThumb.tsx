import type { LedType } from '../../core/data';
import { StripDrawing } from './StripDrawing';

/**
 * Picture of an LED type on the type card (CAL-20): strips and COB are drawn from their `look` data
 * (StripDrawing); strings, neon, single LEDs and pixel strings keep a simple symbol for now.
 */
const CH: Record<LedType['channels'], string[]> = {
  rgb: ['#e53935', '#43a047', '#1e88e5'],
  rgbw: ['#e53935', '#43a047', '#1e88e5', '#fff8e1'],
  rgbcct: ['#e53935', '#43a047', '#1e88e5', '#ffe0a3', '#e3f2fd'],
};

function Drawing({ led }: { led: LedType }) {
  const ch = CH[led.channels];
  switch (led.form) {
    case 'string':
    case 'pixel':
      return (
        <>
          <path d="M2 34 C 22 20, 38 48, 60 34 S 98 20, 118 34" fill="none" stroke="#546e7a" strokeWidth="2" />
          {[16, 46, 76, 106].map((x, i) =>
            led.form === 'string' ? (
              <g key={x}>
                <circle cx={x} cy={i % 2 ? 36 : 30} r="8" fill={ch[i % 3]} stroke="#37474f" strokeWidth="1" />
                <circle cx={x - 2.5} cy={(i % 2 ? 36 : 30) - 2.5} r="2" fill="#fff" opacity="0.7" />
              </g>
            ) : (
              <g key={x}>
                <rect x={x - 10} y={i % 2 ? 27 : 23} width="20" height="16" rx="3" fill="#cfd8dc" stroke="#37474f" />
                {[0, 1, 2].map((k) => (
                  <circle key={k} cx={x - 5 + k * 5} cy={(i % 2 ? 27 : 23) + 8} r="2" fill={ch[k]} />
                ))}
              </g>
            ),
          )}
        </>
      );
    case 'neon':
      return (
        <>
          <rect x="4" y="22" width="112" height="22" rx="11" fill="#eceff1" stroke="#90a4ae" />
          <rect x="10" y="27" width="100" height="12" rx="6" fill="#ff80ab" opacity="0.85" />
          <rect x="10" y="27" width="100" height="5" rx="2.5" fill="#fff" opacity="0.5" />
        </>
      );
    case 'single':
      return (
        <>
          {[30, 60, 90].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 9} 34 v-10 a9 9 0 0 1 18 0 v10 z`} fill={ch[i]} opacity="0.85" stroke="#37474f" />
              <rect x={x - 11} y="34" width="22" height="3" fill="#90a4ae" />
              {[-6, -2, 2, 6].map((dx) => (
                <line key={dx} x1={x + dx} y1="37" x2={x + dx} y2="54" stroke="#78909c" strokeWidth="1.2" />
              ))}
            </g>
          ))}
        </>
      );
    default:
      return null;
  }
}

export function StripThumb({ led, className = 'wled-strip-thumb' }: { led: LedType; className?: string }) {
  if (led.look) return <StripDrawing className={className} look={led.look} channels={led.channels} />;
  return (
    <svg className={className} viewBox="0 12 120 44" aria-hidden="true" focusable="false">
      <Drawing led={led} />
    </svg>
  );
}
