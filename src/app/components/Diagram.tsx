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

const LED_FILL: Record<ColorId, string[]> = {
  r: ['#e53935'],
  g: ['#43a047'],
  b: ['#1e88e5'],
  rgb: ['#ffffff'],
  w: ['#fff3c4'],
  rgbw: ['#fffbe8'],
};

/**
 * System sketch as SVG (CAL-05, CAL-26): replaces the legacy System*.jpg pictures with a drawing that
 * shows the real numbers, in the UI language, for 1 to 12 injections.
 */
export function Diagram({ r, color, noEnd }: { r: CalcResult; color: ColorId; noEnd: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const W = 560;
  const multi = r.injectionPlanning;
  const n = multi ? r.injections.length : 1;
  const distX = 196;
  const stripX = multi ? 286 : 236;
  const stripY = 30;
  const stripW = W - stripX - 6;
  const rowY = (k: number) => 92 + k * 24;
  const H = multi ? Math.max(rowY(n - 1) + 24, 140) : 140;
  const supplyOk = r.supply.ok;
  const mainLabel = supplyOk ? `${fmtMm2(r.supply.wire.mm2, lang)} · AWG ${r.supply.wire.awg}` : t('diagram.noSingleWire');
  const fuse = r.supply.fuse;
  const pos = injectionPositions(n, noEnd);
  const leds = Math.min(14, Math.max(4, Math.round(stripW / 26)));

  return (
    <figure className="wled-diagram mb-0">
      <div className="wled-diagram-scroll" tabIndex={0} role="group" aria-label={t('diagram.scroll')}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="diagram-title" className="w-100 h-auto">
          <title id="diagram-title">{multi ? t('diagram.altMulti', { count: n }) : t('diagram.altSingle', { wire: mainLabel })}</title>
          {/* power supply */}
          <rect x="6" y="24" width="88" height="56" rx="10" className="wled-d-psu" />
          <text x="50" y="47" textAnchor="middle" className="wled-d-psu-text">
            {t('diagram.psu')}
          </text>
          <text x="50" y="66" textAnchor="middle" className="wled-d-psu-text">
            {r.voltage} V
          </text>
          {/* -V (GND) and +V of the supply wire */}
          <line x1="94" y1="38" x2={multi ? distX : stripX} y2="38" className="wled-d-gnd" />
          <line x1="94" y1="66" x2={multi ? distX : stripX} y2="66" className="wled-d-pos" />
          <text x="98" y="33" className="wled-d-small">
            −V
          </text>
          <text x="98" y="61" className="wled-d-small">
            +V
          </text>
          {fuse && (
            <g transform="translate(112 57)">
              <rect width="26" height="18" rx="3" fill={FUSE_FILL[fuse.index]} stroke="#455a64" />
              <text x="13" y="34" textAnchor="middle" className="wled-d-small">
                {fmt(fuse.rating, lang, 1, 0)} A
              </text>
            </g>
          )}
          {/* dimension of the supply wire; numbers are in the caption below (readable on phones) */}
          <line
            x1="94"
            y1="116"
            x2={multi ? distX : stripX}
            y2="116"
            className="wled-d-dim"
            markerStart="url(#arr)"
            markerEnd="url(#arr)"
          />
          <text x={(94 + (multi ? distX : stripX)) / 2} y="134" textAnchor="middle" className="wled-d-small">
            L
          </text>
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="wled-d-arrow" />
            </marker>
          </defs>

          {multi && (
            <>
              {/* distribution with one fuse per injection */}
              <rect x={distX} y="24" width="56" height={rowY(n - 1) - 6} rx="6" className="wled-d-dist" />
              <text x={distX + 28} y="16" textAnchor="middle" className="wled-d-small">
                {t('diagram.distribution')}
              </text>
              {r.injections.map((inj, k) => {
                const px = stripX + pos[k]! * stripW;
                const y = rowY(k);
                return (
                  <g key={inj.n}>
                    <rect x={distX + 14} y={y - 8} width="20" height="14" rx="2" fill={FUSE_FILL[inj.fuse.index]} stroke="#455a64" />
                    <polyline
                      points={`${distX + 34},${y} ${px},${y} ${px},${stripY + 22}`}
                      className={inj.dropTooHigh || inj.wireOverload ? 'wled-d-pos wled-d-badline' : 'wled-d-pos'}
                    />
                    <circle cx={px} cy={stripY + 22} r="3.5" className="wled-d-node" />
                    <text x={Math.min(px + 5, W - 30)} y={y - 5} className="wled-d-small">
                      L{inj.n}
                    </text>
                  </g>
                );
              })}
            </>
          )}

          {/* LED strip */}
          <rect x={stripX} y={stripY} width={stripW} height="22" rx="3" className="wled-d-strip" />
          {Array.from({ length: leds }, (_, i) => (
            <circle
              key={i}
              cx={stripX + 12 + (i * (stripW - 24)) / (leds - 1)}
              cy={stripY + 11}
              r="6"
              fill={LED_FILL[color][0]}
              className="wled-d-led"
            />
          ))}
          <text x={stripX + stripW / 2} y={stripY - 8} textAnchor="middle" className="wled-d-label">
            {t('diagram.strip', { count: r.leds, formatted: fmt(r.leds, lang, 0) })}
          </text>
          {!multi && r.injectionCount > 1 && (
            <text x={stripX + stripW / 2} y={stripY + 44} textAnchor="middle" className="wled-d-small wled-d-bad">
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
