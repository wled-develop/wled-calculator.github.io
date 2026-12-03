import { useTranslation } from 'react-i18next';
import type { Lang } from '../../shared';
import type { CalcResult } from '../../core/calc';
import type { ColorId } from '../../core/data';
import { fmt, fmtM, fmtMm2 } from '../format';
import { FUSE_FILL, injectionPositions } from '../sketch';

/** Small blade fuse in its real colour (CAL-25): users recognise the fuse in the shop drawer. */
export function FuseIcon({ index, size = 22 }: { index: number; size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 20 23" aria-hidden="true" focusable="false" className="wled-fuse">
      <rect x="1" y="1" width="18" height="12" rx="2" fill={FUSE_FILL[index]} stroke="#455a64" strokeWidth="1" />
      <rect x="4" y="13" width="4" height="9" fill="#b0bec5" stroke="#607d8b" strokeWidth="0.6" />
      <rect x="12" y="13" width="4" height="9" fill="#b0bec5" stroke="#607d8b" strokeWidth="0.6" />
    </svg>
  );
}

/** light colour of LED i of `count`: RGB(W) strips show a rainbow, single-colour strips their colour */
function ledLight(color: ColorId, i: number, count: number): string {
  switch (color) {
    case 'r':
      return '#e53935';
    case 'g':
      return '#43a047';
    case 'b':
      return '#1e88e5';
    case 'w':
      return '#ffe9a8';
    default:
      return `hsl(${Math.round((i * 330) / Math.max(1, count - 1))} 90% 55%)`;
  }
}

/** geometry shared by all parts of the sketch */
const W = 560;
const STRIP_Y = 30;
const STRIP_H = 36;
const PAD_Y = STRIP_Y + STRIP_H - 10; // top of the solder pads on the strip
const PAD_CY = PAD_Y + 3.5; // where the wires end (under the pad)
const ROW0 = 96; // +V of the supply wire and of injection L1
const ROW_GAP = 30; // distance between two injections
const PAIR_GAP = 9; // +V above, −V below
const WIRE_DX = 6; // +V left of the pad centre, −V right of it
const rowY = (k: number) => ROW0 + k * ROW_GAP;

/** a pair of wires (+V and −V) from (x0, y) up to the solder pads at padX; the strip covers the wire ends */
function WirePair({ x0, y, padX, bad }: { x0: number; y: number; padX: number; bad: boolean }) {
  const xp = padX - WIRE_DX;
  const xn = padX + WIRE_DX;
  const dash = bad ? ' wled-d-badline' : '';
  return (
    <g>
      <polyline points={`${x0},${y} ${xp},${y} ${xp},${PAD_CY}`} className={`wled-d-pos${dash}`} />
      <polyline points={`${x0},${y + PAIR_GAP} ${xn},${y + PAIR_GAP} ${xn},${PAD_CY}`} className={`wled-d-gnd${dash}`} />
    </g>
  );
}

/**
 * System sketch as SVG (CAL-05, CAL-26): replaces the legacy System*.jpg pictures with a drawing that
 * shows the real numbers, in the UI language, for 1 to 12 injections. Every connection is drawn as a
 * pair of wires (+V red, −V in the text colour) that ends on solder pads on the strip.
 */
export function Diagram({ r, color, noEnd }: { r: CalcResult; color: ColorId; noEnd: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const multi = r.injectionPlanning;
  const n = multi ? r.injections.length : 1;
  const distX = 200;
  const distW = 56;
  const stripX = multi ? 290 : 236;
  const stripW = W - stripX - 6;
  const supplyEnd = multi ? distX : stripX;
  const dimY = rowY(0) + PAIR_GAP + 40;
  const H = Math.max(rowY(n - 1) + PAIR_GAP + 16, dimY + 22);
  const supplyOk = r.supply.ok;
  const mainLabel = supplyOk ? `${fmtMm2(r.supply.wire.mm2, lang)} · AWG ${r.supply.wire.awg}` : t('diagram.noSingleWire');
  const fuse = r.supply.fuse;
  const pos = injectionPositions(n, noEnd);
  // pads stay on the strip, also for an injection at the very start or end
  const padX = (p: number) => Math.min(Math.max(stripX + p * stripW, stripX + 16), stripX + stripW - 16);
  const leds = Math.min(14, Math.max(4, Math.round(stripW / 26)));
  const ledX = (i: number) => stripX + 14 + (i * (stripW - 28)) / (leds - 1);
  const y0 = rowY(0);

  return (
    <figure className="wled-diagram mb-0">
      <div className="wled-diagram-scroll" tabIndex={0} role="group" aria-label={t('diagram.scroll')}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="diagram-title" className="w-100 h-auto">
          <title id="diagram-title">{multi ? t('diagram.altMulti', { count: n }) : t('diagram.altSingle', { wire: mainLabel })}</title>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="wled-d-arrow" />
            </marker>
          </defs>

          {/* power supply with +V and −V terminals on the right */}
          <rect x="6" y={y0 - 26} width="88" height="60" rx="10" className="wled-d-psu" />
          <text x="50" y={y0 - 3} textAnchor="middle" className="wled-d-psu-text">
            {t('diagram.psu')}
          </text>
          <text x="50" y={y0 + 17} textAnchor="middle" className="wled-d-psu-text">
            {r.voltage} V
          </text>

          {/* supply wire: to the distribution, or straight to the strip */}
          {multi ? (
            <>
              <line x1="94" y1={y0} x2={supplyEnd} y2={y0} className="wled-d-pos" />
              <line x1="94" y1={y0 + PAIR_GAP} x2={supplyEnd} y2={y0 + PAIR_GAP} className="wled-d-gnd" />
            </>
          ) : (
            <WirePair x0={94} y={y0} padX={padX(0)} bad={false} />
          )}
          <text x="98" y={y0 - 5} className="wled-d-small">
            +V
          </text>
          <text x="98" y={y0 + PAIR_GAP + 17} className="wled-d-small">
            −V
          </text>
          {fuse && (
            <g transform={`translate(126 ${y0 - 9})`}>
              <rect width="26" height="18" rx="3" fill={FUSE_FILL[fuse.index]} stroke="#455a64" />
              <text x="13" y="-6" textAnchor="middle" className="wled-d-small">
                {fmt(fuse.rating, lang, 1, 0)} A
              </text>
            </g>
          )}

          {/* dimension of the supply wire; numbers are in the caption below (readable on phones) */}
          <line x1="94" y1={dimY} x2={supplyEnd} y2={dimY} className="wled-d-dim" markerStart="url(#arr)" markerEnd="url(#arr)" />
          <text x={(94 + supplyEnd) / 2} y={dimY + 17} textAnchor="middle" className="wled-d-small">
            L
          </text>

          {multi && (
            <>
              {/* distribution with one fuse per injection; each injection gets its own +V and −V */}
              {r.injections.map((inj, k) => (
                <WirePair key={inj.n} x0={distX + distW} y={rowY(k)} padX={padX(pos[k]!)} bad={inj.dropTooHigh || inj.wireOverload} />
              ))}
              <rect x={distX} y={y0 - 22} width={distW} height={rowY(n - 1) - y0 + PAIR_GAP + 34} rx="6" className="wled-d-dist" />
              <text x={distX + distW / 2} y={y0 - 30} textAnchor="middle" className="wled-d-small">
                {t('diagram.distribution')}
              </text>
              {r.injections.map((inj, k) => (
                <g key={inj.n}>
                  <rect x={distX + 8} y={rowY(k) - 6} width="20" height="12" rx="2" fill={FUSE_FILL[inj.fuse.index]} stroke="#455a64" />
                  <line x1={distX + 28} y1={rowY(k)} x2={distX + distW} y2={rowY(k)} className="wled-d-pos" />
                  <text x={distX + distW + 6} y={rowY(k) - 5} className="wled-d-small">
                    L{inj.n}
                  </text>
                </g>
              ))}
            </>
          )}

          {/* LED strip: chips with their light colour on top, solder pads at the bottom edge */}
          <rect x={stripX} y={STRIP_Y} width={stripW} height={STRIP_H} rx="3" className="wled-d-strip" />
          {Array.from({ length: leds }, (_, i) => (
            <g key={i}>
              <rect x={ledX(i) - 7} y={STRIP_Y + 5} width="14" height="14" rx="2" className="wled-d-chip" />
              <circle cx={ledX(i)} cy={STRIP_Y + 12} r="5" fill={ledLight(color, i, leds)} />
              {color === 'rgbw' && <circle cx={ledX(i)} cy={STRIP_Y + 12} r="1.8" fill="#fff" />}
            </g>
          ))}
          {multi
            ? r.injections.map((inj, k) => (
                <g key={inj.n}>
                  <rect x={padX(pos[k]!) - WIRE_DX - 4} y={PAD_Y} width="8" height="7" rx="1" className="wled-d-pad" />
                  <rect x={padX(pos[k]!) + WIRE_DX - 4} y={PAD_Y} width="8" height="7" rx="1" className="wled-d-pad" />
                </g>
              ))
            : [-WIRE_DX, WIRE_DX].map((dx) => (
                <rect key={dx} x={padX(0) + dx - 4} y={PAD_Y} width="8" height="7" rx="1" className="wled-d-pad" />
              ))}
          <text x={stripX + stripW / 2} y={STRIP_Y - 8} textAnchor="middle" className="wled-d-label">
            {t('diagram.strip', { count: r.leds, formatted: fmt(r.leds, lang, 0) })}
          </text>
          {!multi && r.injectionCount > 1 && (
            <text x={stripX + (stripW + 40) / 2} y={STRIP_Y + STRIP_H + 20} textAnchor="middle" className="wled-d-small wled-d-bad">
              {t('diagram.needsInjections', { count: r.injectionCount })}
            </text>
          )}
        </svg>
      </div>
      <figcaption className="small text-body-secondary mt-1">
        {t(multi ? 'diagram.captionMulti' : 'diagram.caption', {
          m: fmtM(r.wireCm, lang),
          wire: mainLabel,
          fuse: fuse ? `${fmt(fuse.rating, lang, 1, 0)} A` : '–',
        })}
      </figcaption>
    </figure>
  );
}
