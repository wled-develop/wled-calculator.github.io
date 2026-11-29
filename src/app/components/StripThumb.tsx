import type { LedType } from '../../core/data';

/**
 * Picture of an LED type (CAL-20). A real photo wins if src/assets/strips/<id>.webp exists (the owner
 * adds photos later); otherwise a drawing of the form (strip, COB, string …) with the colour channels,
 * so the types can already be told apart visually. Missing photos are never requested.
 */
const PHOTOS = import.meta.glob<string>('../../assets/strips/*.webp', { eager: true, import: 'default', query: '?url' });
const stripPhoto = (id: string): string | undefined => PHOTOS[`../../assets/strips/${id}.webp`];

const CH: Record<LedType['channels'], string[]> = {
  rgb: ['#e53935', '#43a047', '#1e88e5'],
  rgbw: ['#e53935', '#43a047', '#1e88e5', '#fff8e1'],
  rgbcct: ['#e53935', '#43a047', '#1e88e5', '#ffe0a3', '#e3f2fd'],
};

function Chip({ x, y, size, channels }: { x: number; y: number; size: number; channels: string[] }) {
  const w = size / channels.length;
  return (
    <g>
      <rect x={x - 1} y={y - 1} width={size + 2} height={size + 2} rx={1.5} fill="#f5f5f5" stroke="#9e9e9e" strokeWidth={0.6} />
      {channels.map((c, i) => (
        <rect key={i} x={x + i * w} y={y} width={w} height={size} fill={c} />
      ))}
    </g>
  );
}

function Drawing({ led }: { led: LedType }) {
  const ch = CH[led.channels];
  switch (led.form) {
    case 'cob':
      return (
        <>
          <defs>
            <linearGradient id={`cob-${led.id}`} x1="0" x2="1">
              <stop offset="0" stopColor="#ff5252" />
              <stop offset="0.33" stopColor="#69f0ae" />
              <stop offset="0.66" stopColor="#448aff" />
              <stop offset="1" stopColor={led.channels === 'rgb' ? '#ff5252' : '#fff3c4'} />
            </linearGradient>
          </defs>
          <rect x="4" y="24" width="112" height="18" rx="3" fill="#eceff1" stroke="#90a4ae" />
          <rect x="7" y="28" width="106" height="10" rx="5" fill={`url(#cob-${led.id})`} />
        </>
      );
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
    default: {
      const narrow = led.id === 'ws2812-mini-5v';
      const h = narrow ? 10 : 18;
      const y = 33 - h / 2;
      const size = narrow ? 6 : 10;
      const n = narrow ? 7 : led.group && led.group > 1 ? 6 : 5;
      return (
        <>
          <rect x="2" y={y} width="116" height={h} rx="2" fill="#fafafa" stroke="#90a4ae" />
          {Array.from({ length: n }, (_, i) => {
            const x = 8 + i * (104 / n) + (104 / n - size) / 2;
            return <Chip key={i} x={x} y={33 - size / 2} size={size} channels={ch} />;
          })}
          {led.group && led.group > 1 && !narrow && (
            <>
              <line x1="54" y1={y - 2} x2="54" y2={y + h + 2} stroke="#bf360c" strokeDasharray="2 2" />
              <line x1="106" y1={y - 2} x2="106" y2={y + h + 2} stroke="#bf360c" strokeDasharray="2 2" />
            </>
          )}
          {led.clockLine && (
            <text x="60" y={y + h + 11} textAnchor="middle" fontSize="9" fill="#607d8b">
              DATA · CLK
            </text>
          )}
        </>
      );
    }
  }
}

export function StripThumb({ led, className = 'wled-strip-thumb' }: { led: LedType; className?: string }) {
  const photo = stripPhoto(led.id);
  if (photo) return <img className={className} src={photo} alt="" width={120} height={66} loading="lazy" />;
  return (
    <svg className={className} viewBox="0 0 120 66" width={120} height={66} aria-hidden="true" focusable="false">
      <Drawing led={led} />
    </svg>
  );
}
