import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LEDS } from '../../src/core/data';
import { StripDrawing } from '../../src/app/components/StripDrawing';
import { StripThumb } from '../../src/app/components/StripThumb';
import { outLabel, segmentParts } from '../../src/app/strip';

/** CAL-20: strip pictures are drawn from data/leds.json `look`, so every type must render cleanly */
const STRIPS = LEDS.filter((l) => l.look);
const svgText = (el: Element) => el.outerHTML;

describe('strip drawing', () => {
  it('has a look for every strip and COB type', () => {
    expect(STRIPS.map((l) => l.form).every((f) => f === 'strip' || f === 'cob')).toBe(true);
    expect(STRIPS).toHaveLength(LEDS.filter((l) => l.form === 'strip' || l.form === 'cob').length);
  });

  it.each(STRIPS.map((l) => [l.id, l] as const))('%s renders labelled pads at both ends without NaN', (_id, l) => {
    const { container } = render(<StripDrawing look={l.look!} channels={l.channels} />);
    const svg = container.querySelector('svg')!;
    expect(svgText(svg)).not.toMatch(/NaN|undefined|Infinity/);
    const labels = [...svg.querySelectorAll('text')].map((t) => t.textContent);
    const pins = l.look!.pins.filter((p) => p !== '');
    expect(labels).toEqual([...pins, ...pins.map(outLabel)]);
  });

  it.each(STRIPS.flatMap((l) => l.densities.map((d) => [l.id, d.ledsPerM, l] as const)))(
    '%s at %i LEDs/m renders to scale without NaN',
    (_id, ledsPerM, l) => {
      const { container } = render(<StripDrawing look={l.look!} channels={l.channels} ledsPerM={ledsPerM} />);
      const html = svgText(container.querySelector('svg')!);
      expect(html).not.toMatch(/NaN|undefined|Infinity/);
      expect(html).toContain('10 cm');
    },
  );

  it('draws the real LED count for 10 cm', () => {
    const l = LEDS.find((x) => x.id === 'ws2812b-5v')!;
    for (const [d, n] of [
      [30, 3],
      [60, 6],
      [144, 14],
    ] as const) {
      const { container } = render(<StripDrawing look={l.look!} channels={l.channels} ledsPerM={d} />);
      // one lens circle per 5050 LED
      expect(container.querySelectorAll('circle[r="2.05"]')).toHaveLength(n);
    }
  });

  it('builds segments from the data', () => {
    const look = LEDS.find((x) => x.id === 'ws2811-12v')!.look!;
    expect(segmentParts(look)).toEqual(['led', 'led', 'cap', 'ic', 'led']);
    expect(segmentParts(LEDS.find((x) => x.id === 'ws2812b-5v')!.look!)).toEqual(['led', 'cap']);
    expect(segmentParts(LEDS.find((x) => x.id === 'ws2805-rgbcct-24v')!.look!).filter((k) => k === 'led')).toHaveLength(6);
    expect(outLabel('DIN')).toBe('DO');
    expect(outLabel('BI')).toBe('BO');
    expect(outLabel('CI')).toBe('CO');
    expect(outLabel('+12V')).toBe('+12V');
  });

  it('keeps a symbol for the other forms', () => {
    for (const l of LEDS.filter((x) => !x.look)) {
      const { container } = render(<StripThumb led={l} />);
      expect(container.querySelector('svg')!.childElementCount).toBeGreaterThan(0);
    }
  });
});
