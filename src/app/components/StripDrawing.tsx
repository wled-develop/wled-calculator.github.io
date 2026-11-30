import { Fragment, type ReactNode } from 'react';
import type { LedType } from '../../core/data';
import { itemWidth, type Kind, outLabel, segmentParts, type StripLook } from '../strip';

/**
 * Parametric drawing of an addressable LED strip (CAL-20), built only from `look` in data/leds.json:
 * board colour and width, labelled solder pads, LED package with its legs and colour channels,
 * separate driver IC, cut points and data direction. Own drawings, modelled on how typical strips are
 * built (no traced photos), so new types need data only.
 *
 * - `fit`: one cut segment from pad to pad (two for single-LED segments), spacing compressed so that
 *   every type fits the same frame; used on the type cards. Same mm scale for all types, so a 5 mm mini
 *   strip looks thinner than a 12 mm WS2815.
 * - `scale`: 10 cm of strip at the real LED spacing for `ledsPerM`, with a ruler (amount step).
 */
type Channels = LedType['channels'];

const BOARD = {
  white: { fill: '#f4f5f1', edge: '#c3c7bd', ink: '#2a2a2a' },
  black: { fill: '#1f2123', edge: '#45494d', ink: '#f1f1f1' },
};
const COPPER = '#c8864a';
const COPPER_HI = '#e0a66a';
const LEG = '#d3d3d3';
const LEG_EDGE = '#8f8f8f';
const DIE = { r: '#d84c45', g: '#4caf50', b: '#3f7fd8' };
const WARM = '#f2c14e';
const CCT_COLD = '#fbefc0';
const CCT_WARM = '#f2a03a';

export const FIT_W = 60;
export const FIT_H = 14;
export const SCALE_MM = 100;

const LEGS: Record<StripLook['led'], number> = { '5050-4': 2, '5050-6': 3, '5050-8': 4, '5050-10': 5, '2020': 2, cob: 0 };

/** rows of the pads (y in mm from the top edge); COB: pads above and below the light band */
function padRows(look: StripLook): { label: string; y: number }[] {
  const w = look.widthMm;
  const split = look.pins.indexOf('');
  if (look.led !== 'cob' || split < 0) {
    const pitch = w / look.pins.length;
    return look.pins.map((label, i) => ({ label, y: (i + 0.5) * pitch }));
  }
  const top = look.pins.slice(0, split);
  const bottom = look.pins.slice(split + 1);
  return [
    ...top.map((label, i) => ({ label, y: w * (0.12 + i * 0.12) })),
    ...bottom.map((label, i) => ({ label, y: w * (0.7 + (i * 0.22) / Math.max(1, bottom.length - 1)) })),
  ];
}

const padHeight = (look: StripLook) => Math.min(1.5, (look.widthMm / look.pins.length) * 0.62);
const fontSize = (look: StripLook) => Math.min(1.7, (look.widthMm / look.pins.length) * 0.6);
const labelZone = (look: StripLook) => 2.6 + Math.max(...look.pins.map((p) => p.length)) * fontSize(look) * 0.64 + 0.7;

const r2 = (n: number) => Math.round(n * 100) / 100;
/** several rectangles as one path (fewer DOM nodes: the card list draws 27 strips) */
const rects = (list: [number, number, number, number][]) =>
  list.map(([x, y, w, h]) => `M${r2(x)} ${r2(y)}h${r2(w)}v${r2(h)}h${r2(-w)}z`).join('');

/** pills (rounded pads) as one path */
const pills = (list: [number, number, number, number][]) =>
  list
    .map(([x, y, w, h]) => {
      const r = r2(h / 2);
      return `M${r2(x + r)} ${r2(y)}h${r2(w - h)}a${r} ${r} 0 0 1 0 ${r2(h)}h${r2(h - w)}a${r} ${r} 0 0 1 0 ${r2(-h)}z`;
    })
    .join('');

function Pads({ look, x, side }: { look: StripLook; x: number; side: 'in' | 'out' | 'cut' }) {
  const ph = padHeight(look);
  const ink = BOARD[look.pcb].ink;
  const fs = fontSize(look);
  const rows = padRows(look);
  const padX = side === 'cut' ? x - 1.4 : side === 'in' ? -1 : x - 2.2;
  const padW = side === 'cut' ? 2.8 : 3.2;
  const hiX = side === 'in' ? 0.2 : side === 'out' ? x - 1.6 : x - 1;
  const hiW = side === 'cut' ? 2 : 1.4;
  return (
    <>
      <path d={pills(rows.map(({ y }) => [padX, y - ph / 2, padW, ph]))} fill={COPPER} />
      <path d={pills(rows.map(({ y }) => [hiX, y - ph / 2 + ph * 0.15, hiW, ph * 0.22]))} fill={COPPER_HI} />
      {side !== 'cut' &&
        rows.map(({ label, y }) => (
          <text
            key={`${label}${y}`}
            x={side === 'in' ? 2.6 : x - 2.6}
            y={y}
            textAnchor={side === 'in' ? 'start' : 'end'}
            dominantBaseline="central"
            fontSize={fs}
            fontWeight={600}
            fill={ink}
          >
            {side === 'in' ? label : outLabel(label)}
          </text>
        ))}
      {side === 'cut' && (
        <line x1={x} y1={0.2} x2={x} y2={look.widthMm - 0.2} stroke={ink} strokeWidth={0.12} strokeDasharray="0.5 0.4" opacity={0.6} />
      )}
    </>
  );
}

function Legs({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  const lw = (w / n) * 0.5;
  const list: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const lx = x + (i + 0.5) * (w / n) - lw / 2;
    list.push([lx, y - 0.75, lw, 1.1], [lx, y + h - 0.35, lw, 1.1]);
  }
  return <path d={rects(list)} fill={LEG} stroke={LEG_EDGE} strokeWidth={0.08} />;
}

function Dies({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  return (
    <>
      {(['r', 'g', 'b'] as const).map((c, i) => (
        <rect key={c} x={cx + (i - 1) * s * 1.35 - s / 2} y={cy - s / 2} width={s} height={s} fill={DIE[c]} />
      ))}
    </>
  );
}

function Led({ x, cy, look, channels }: { x: number; cy: number; look: StripLook; channels: Channels }) {
  if (look.led === '2020') {
    const s = 2.2;
    return (
      <>
        <Legs x={x} y={cy - s / 2} w={s} h={s} n={2} />
        <rect x={x} y={cy - s / 2} width={s} height={s} rx={0.15} fill="#f7f7f4" stroke="#b5b5b0" strokeWidth={0.1} />
        <circle cx={x + s / 2} cy={cy} r={0.8} fill="#e6e6e1" />
        <Dies cx={x + s / 2} cy={cy} s={0.22} />
      </>
    );
  }
  const s = 5;
  const y = cy - s / 2;
  const cx = x + s / 2;
  let lens: ReactNode;
  if (look.led === '5050-10' || channels === 'rgbcct') {
    lens = (
      <>
        <rect x={x + 0.4} y={y + 0.5} width={1.2} height={4} rx={0.2} fill={CCT_COLD} stroke="#d9cf9f" strokeWidth={0.08} />
        <rect x={x + 3.4} y={y + 0.5} width={1.2} height={4} rx={0.2} fill={CCT_WARM} />
        <rect x={x + 1.85} y={y + 1.2} width={1.3} height={2.6} rx={0.2} fill="#e6e6e1" />
        <g transform={`rotate(90 ${cx} ${cy})`}>
          <Dies cx={cx} cy={cy} s={0.3} />
        </g>
      </>
    );
  } else if (look.led === '5050-8') {
    lens = (
      <>
        <rect x={x + 0.45} y={y + 0.45} width={4.1} height={4.1} rx={0.6} fill="#ecece7" />
        <rect x={x + 0.45} y={y + 0.45} width={1.7} height={4.1} rx={0.6} fill={WARM} />
        <Dies cx={cx + 0.9} cy={cy} s={0.32} />
      </>
    );
  } else {
    lens = (
      <>
        <circle cx={cx} cy={cy} r={2.05} fill="#ecece7" stroke="#d2d2cc" strokeWidth={0.1} />
        {channels === 'rgbw' && <path d={`M${cx} ${cy - 2.05} A2.05 2.05 0 0 1 ${cx} ${cy + 2.05} Z`} fill={WARM} />}
        <Dies cx={channels === 'rgbw' ? cx - 0.9 : cx} cy={cy} s={0.34} />
      </>
    );
  }
  return (
    <>
      <Legs x={x} y={y} w={s} h={s} n={LEGS[look.led]} />
      <rect x={x} y={y} width={s} height={s} rx={0.25} fill="#f8f8f5" stroke="#b0b0aa" strokeWidth={0.12} />
      {lens}
    </>
  );
}

function Ic({ x, cy, k = 1 }: { x: number; cy: number; k?: number }) {
  const w = 4.9 * k;
  const h = 3.9 * k;
  return (
    <>
      <Legs x={x} y={cy - h / 2} w={w} h={h} n={4} />
      <rect x={x} y={cy - h / 2} width={w} height={h} rx={0.2} fill="#232323" stroke="#555" strokeWidth={0.1} />
      <circle cx={x + 0.7 * k} cy={cy + h / 2 - 0.7 * k} r={0.3 * k} fill="#555" />
    </>
  );
}

function Passive({ x, cy, kind, k = 1 }: { x: number; cy: number; kind: 'cap' | 'res'; k?: number }) {
  const w = 0.9 * k;
  const h = 1.7 * k;
  return (
    <>
      <rect x={x} y={cy - h / 2} width={w} height={h} rx={0.12} fill={kind === 'cap' ? '#c9a77c' : '#2b2b2b'} />
      <path
        d={rects([
          [x, cy - h / 2, w, h * 0.22],
          [x, cy + h / 2 - h * 0.22, w, h * 0.22],
        ])}
        fill={LEG}
      />
    </>
  );
}

function Part({
  kind,
  x,
  cy,
  look,
  channels,
  k = 1,
}: {
  kind: Kind;
  x: number;
  cy: number;
  look: StripLook;
  channels: Channels;
  k?: number;
}) {
  if (kind === 'led') return <Led x={x} cy={cy} look={look} channels={channels} />;
  if (kind === 'ic') return <Ic x={x} cy={cy} k={k} />;
  return <Passive x={x} cy={cy} kind={kind} k={k} />;
}

function Arrow({ x, cy, ink }: { x: number; cy: number; ink: string }) {
  return <path d={`M${x} ${cy - 0.18} h1.7 v-0.6 l1.1 0.78 l-1.1 0.78 v-0.6 h-1.7 z`} fill={ink} />;
}

/** COB: silicone band over the densely packed chips, faint dots hint at the colour channels */
function CobBand({ look, channels, length }: { look: StripLook; channels: Channels; length: number }) {
  const w = look.widthMm;
  const y = w * 0.25;
  const h = w * 0.33;
  const dots = channels === 'rgbw' ? [DIE.r, DIE.g, DIE.b, WARM] : [DIE.r, DIE.g, DIE.b];
  const n = Math.floor(length / 0.9);
  return (
    <>
      <rect x={0} y={y} width={length} height={h} fill={channels === 'rgbw' ? '#f6e3a4' : '#e8e8e2'} />
      {dots.map((c, k) => (
        <path
          key={c}
          d={rects(
            Array.from({ length: Math.ceil((n - k) / dots.length) }, (_, j): [number, number, number, number] => [
              0.25 + (k + j * dots.length) * 0.9,
              y + h / 2 - 0.2,
              0.4,
              0.4,
            ]),
          )}
          fill={c}
          opacity={0.35}
        />
      ))}
      <rect x={0} y={y} width={length} height={h * 0.18} fill="#fff" opacity={0.55} />
      <line x1={0} y1={y} x2={length} y2={y} stroke="#a9a9a2" strokeWidth={0.16} />
      <line x1={0} y1={y + h} x2={length} y2={y + h} stroke="#a9a9a2" strokeWidth={0.16} />
    </>
  );
}

/** parts laid out evenly between a and b; returns the largest free gap for the direction arrow */
function layout(kinds: Kind[], look: StripLook, a: number, b: number, k: number) {
  const widths = kinds.map((kd) => itemWidth(kd, look) * (kd === 'led' ? 1 : k));
  const gap = (b - a - widths.reduce((s, x) => s + x, 0)) / (kinds.length + 1);
  let x = a + gap;
  return {
    gap,
    items: kinds.map((kind, i) => {
      const at = x;
      x += widths[i]! + gap;
      return { kind, x: at };
    }),
  };
}

function FitStrip({ look, channels }: { look: StripLook; channels: Channels }) {
  const w = look.widthMm;
  const board = BOARD[look.pcb];
  const cob = look.led === 'cob';
  const segs = look.segment === 1 && !cob ? 2 : 1;
  const zone = labelZone(look);
  const inner = FIT_W - 2 * zone;
  const segLen = inner / segs;
  const k = cob ? 0.62 : 1;
  const rows = padRows(look);
  const cy = cob ? (rows.at(-1)!.y + rows.at(-2)!.y) / 2 : w / 2;
  const parts: ReactNode[] = [];
  let arrowAt: number | null = null;
  for (let s = 0; s < segs; s++) {
    const a = zone + s * segLen + (s > 0 ? 1.6 : 0);
    const b = zone + (s + 1) * segLen - (s < segs - 1 ? 1.6 : 0);
    const { gap, items } = layout(segmentParts(look), look, a, b, k);
    if (s === 0 && gap >= 3.2 && !cob) arrowAt = a + gap / 2 - 1.4;
    items.forEach((it, i) => parts.push(<Part key={`${s}-${i}`} kind={it.kind} x={it.x} cy={cy} look={look} channels={channels} k={k} />));
  }
  if (cob) arrowAt = FIT_W / 2 - 1.4;
  return (
    <>
      <rect x={0} y={0} width={FIT_W} height={w} fill={board.fill} stroke={board.edge} strokeWidth={0.15} />
      {cob && <CobBand look={look} channels={channels} length={FIT_W} />}
      <Pads look={look} x={0} side="in" />
      <Pads look={look} x={FIT_W} side="out" />
      {Array.from({ length: segs - 1 }, (_, i) => (
        <Pads key={i} look={look} x={zone + (i + 1) * segLen} side="cut" />
      ))}
      {parts}
      {arrowAt !== null && (
        <Arrow x={arrowAt} cy={cob ? w * 0.13 : look.segment === 1 ? w / 2 : Math.min(w / 2 - 3.3, 1.2) + 0.3} ink={board.ink} />
      )}
    </>
  );
}

function ScaleStrip({ look, channels, ledsPerM }: { look: StripLook; channels: Channels; ledsPerM: number }) {
  const w = look.widthMm;
  const board = BOARD[look.pcb];
  const cob = look.led === 'cob';
  const pitch = 1000 / ledsPerM;
  const ledW = itemWidth('led', look);
  const free = pitch - ledW;
  const parts: ReactNode[] = [];
  const cuts: number[] = [];
  if (cob) {
    // COB: the chips are under the band; only the driver ICs per segment are drawn
    const seg = pitch * look.segment;
    for (let x = seg; x < SCALE_MM; x += seg) cuts.push(x);
    if (look.ic) for (let x = seg / 2; x < SCALE_MM - 2; x += seg) parts.push(<Ic key={x} x={x - 1.5} cy={w * 0.8} k={0.62} />);
  } else {
    const n = Math.ceil(SCALE_MM / pitch);
    const before = Math.ceil(look.segment / 2);
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * pitch;
      if (cx + ledW / 2 > SCALE_MM - 0.3) break;
      parts.push(<Led key={`l${i}`} x={cx - ledW / 2} cy={w / 2} look={look} channels={channels} />);
      const inSeg = i % look.segment;
      if (inSeg === look.segment - 1) cuts.push((i + 1) * pitch);
      if (look.ic && inSeg === before - 1 && free >= 5.6 && cx + pitch / 2 + 2.6 < SCALE_MM)
        parts.push(<Ic key={`i${i}`} x={cx + pitch / 2 - 2.45} cy={w / 2} />);
      else if (look.segment === 1 && free >= 2.8 && cx + ledW / 2 + 1.6 < SCALE_MM)
        parts.push(<Passive key={`c${i}`} x={cx + ledW / 2 + 0.5} cy={w / 2} kind="cap" />);
    }
  }
  const ph = padHeight(look);
  // half width of the pads at a cut point; at high densities there is no room, then only the dashed line
  const padHalf = cob ? 1.2 : Math.min(1.2, free / 2 - 0.2);
  return (
    <>
      <rect x={0} y={0} width={SCALE_MM} height={w} fill={board.fill} stroke={board.edge} strokeWidth={0.15} />
      {cob && <CobBand look={look} channels={channels} length={SCALE_MM} />}
      {padRows(look).map(({ label, y }) => (
        <rect key={`${label}${y}`} x={-1} y={y - ph / 2} width={2.2} height={ph} rx={ph / 2} fill={COPPER} />
      ))}
      {cuts
        .filter((x) => x < SCALE_MM - 0.5)
        .map((x) => (
          <Fragment key={x}>
            {padHalf >= 0.4 &&
              padRows(look).map(({ label, y }) => (
                <rect key={`${label}${y}`} x={x - padHalf} y={y - ph / 2} width={2 * padHalf} height={ph} rx={ph / 2} fill={COPPER} />
              ))}
            <line x1={x} y1={0.2} x2={x} y2={w - 0.2} stroke={board.ink} strokeWidth={0.12} strokeDasharray="0.5 0.4" opacity={0.6} />
          </Fragment>
        ))}
      {parts}
      <g transform={`translate(0 ${w + 1.4})`} stroke="currentColor" fill="currentColor" strokeWidth={0.15}>
        <line x1={0} y1={0} x2={SCALE_MM} y2={0} />
        {Array.from({ length: 21 }, (_, i) => (
          <line key={i} x1={i * 5} y1={0} x2={i * 5} y2={i % 2 ? 0.8 : 1.4} />
        ))}
        <g stroke="none" fontSize={2} textAnchor="middle">
          <text x={0.6} y={3.6} textAnchor="start">
            0
          </text>
          <text x={50} y={3.6}>
            5
          </text>
          <text x={SCALE_MM - 0.2} y={3.6} textAnchor="end">
            10 cm
          </text>
        </g>
      </g>
    </>
  );
}

export function StripDrawing({
  look,
  channels,
  ledsPerM,
  className,
}: {
  look: StripLook;
  channels: Channels;
  /** given: 10 cm at real spacing with ruler; omitted: one segment, fitted to the card frame */
  ledsPerM?: number;
  className?: string;
}) {
  const scale = ledsPerM !== undefined;
  const vw = scale ? SCALE_MM : FIT_W;
  const top = scale ? 0.6 : (FIT_H - look.widthMm) / 2;
  const vh = scale ? look.widthMm + 6 : FIT_H;
  return (
    <svg
      className={className}
      viewBox={`-0.4 0 ${vw + 0.8} ${vh}`}
      aria-hidden="true"
      focusable="false"
      fontFamily="system-ui, 'Segoe UI', Arial, sans-serif"
    >
      <g transform={`translate(0 ${top})`}>
        {scale ? <ScaleStrip look={look} channels={channels} ledsPerM={ledsPerM} /> : <FitStrip look={look} channels={channels} />}
      </g>
    </svg>
  );
}
