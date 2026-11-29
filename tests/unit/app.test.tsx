import { fireEvent, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';
import { buildUrl } from '../../src/app/url';
import { site } from '../../src/app/site';
import { defaultState, queryToState } from '../../src/app/state';
import { ExampleCalc } from '../../src/examples/Examples';
import de from '../../src/app/locales/de.json';
import en from '../../src/app/locales/en.json';
import { initI18n } from '../../src/shared';

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
  initI18n(site.languages, { de, en }, { lng: 'de' });
});
beforeEach(() => {
  history.replaceState(null, '', '/?lang=de');
  void i18next.changeLanguage('de');
});

describe('guided calculation (CAL-20…CAL-28)', () => {
  it('starts with the type cards and an empty result', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Welchen LED-Streifen verwenden Sie?' })).toBeInTheDocument();
    expect(screen.getByText(/Wählen Sie links einen LED-Typ/)).toBeInTheDocument();
    expect(document.querySelectorAll('[data-led]')).toHaveLength(27);
  });

  it('filters by voltage and form', () => {
    render(<App />);
    fireEvent.click(within(screen.getByRole('group', { name: 'Spannung' })).getByRole('button', { name: '24 V' }));
    expect(document.querySelectorAll('[data-led]')).toHaveLength(5);
    fireEvent.click(within(screen.getByRole('group', { name: 'Bauform' })).getByRole('button', { name: 'COB' }));
    expect([...document.querySelectorAll('[data-led]')].map((e) => e.getAttribute('data-led'))).toEqual(['cob-rgb-24v', 'cob-rgbw-24v']);
  });

  it('type → amount → colour → supply, the result follows every input and lands in the URL', () => {
    render(<App />);
    fireEvent.click(document.querySelector('[data-led="ws2812b-5v"]')!);
    expect(screen.getByRole('heading', { name: 'Wie lang ist der Streifen?' })).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('length'), { target: { value: '3' } });
    expect(screen.getByTestId('power')).toHaveTextContent('18,5 W');
    expect(screen.getByTestId('current')).toHaveTextContent('3,70 A');
    fireEvent.click(screen.getByTestId('next'));
    expect(screen.getByRole('heading', { name: 'Farbe und Helligkeit' })).toBeInTheDocument();
    // RGB-only strip: no white options
    expect(screen.queryByRole('button', { name: /Weiß \(zusatz LED\)/ })).toBeNull();
    fireEvent.click(screen.getByTestId('next'));
    // jsdom reports en-US, so the region default is AWG (CAL-22); switch to EU
    expect(screen.getByRole('button', { name: 'US (AWG)' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'EU (mm²)' }));
    fireEvent.change(screen.getByTestId('wire-length'), { target: { value: '1,5' } });
    expect(screen.getByTestId('wire')).toHaveTextContent('1 mm²');
    expect(location.search).toContain('led=ws2812b-5v');
    expect(location.search).toContain('m=3');
    expect(location.search).toContain('w=150');
    expect(location.search).toContain('lang=de');
  });

  it('offers the injection planning actively and shows one card per injection', () => {
    history.replaceState(null, '', '/?led=ws2812b-5v&m=10&d=60&c=rgb&w=150&std=eu');
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Dieser Streifen braucht 4 Einspeisungen.');
    fireEvent.click(screen.getByTestId('plan-injections'));
    expect(screen.getByRole('heading', { name: 'Einspeisungen planen' })).toBeInTheDocument();
    for (const n of [1, 2, 3, 4]) expect(screen.getByTestId(`inj-${n}`)).toBeInTheDocument();
    expect(screen.getByTestId('inj-1')).toHaveTextContent('L1 · Anfang');
    expect(screen.getByTestId('inj-4')).toHaveTextContent('L4 · Ende');
    fireEvent.click(screen.getByRole('switch', { name: 'Keine Einspeisung am Streifenende' }));
    expect(screen.getByTestId('inj-1')).toHaveTextContent('L1 · Anfang');
    expect(screen.queryByText(/L\d · Ende/)).toBeNull();
    expect(location.search).toContain('ne=1');
    expect(document.querySelector('[data-product="fuse-board"]')).not.toBeNull();
  });

  it('explains when one supply wire is impossible', () => {
    history.replaceState(null, '', '/?led=ws2815-12v&m=20&d=144&c=rgb&w=300&std=eu');
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Zu viel Strom für eine einzelne Zuleitung');
    expect(screen.getByTestId('fuse')).toHaveTextContent('zu hoher Strom');
  });

  it('shows the pixel count for grouped types (CAL-29)', () => {
    history.replaceState(null, '', '/?led=cob-rgb-24v&m=1&d=240&c=rgb&w=50');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^✓ Menge/ }));
    expect(screen.getByText(/etwa 20 LEDs ein/)).toBeInTheDocument();
  });

  it('switches the whole page to English', () => {
    history.replaceState(null, '', '/?led=ws2812b-5v&m=3&d=30&c=rgb&w=50');
    render(<App />);
    fireEvent.change(screen.getByLabelText('Sprache'), { target: { value: 'en' } });
    expect(screen.getByRole('heading', { name: 'Result' })).toBeInTheDocument();
    expect(screen.getByTestId('current')).toHaveTextContent('3.70 A');
  });
});

describe('links', () => {
  it('buildUrl keeps lang and hash, drops stale parameters', () => {
    const s = queryToState('led=ws2812b-5v&n=90', defaultState('eu'));
    expect(buildUrl(s, { pathname: '/', search: '?lang=en&old=1', hash: '#x' })).toBe(
      '/?led=ws2812b-5v&n=90&d=30&c=rgb&w=50&std=eu&lang=en#x',
    );
  });
});

describe('examples (CAL-06)', () => {
  it('computes an example live and links it into the calculator', () => {
    render(<ExampleCalc query="led=sk6812-rgbw-5v&n=152&d=30&c=rgbw&w=50&std=eu&vd=0.4&inj=20.20" />);
    expect(document.body).toHaveTextContent('37,0 W');
    expect(document.body).toHaveTextContent('0,75 mm²');
    expect(screen.getByRole('table')).toHaveTextContent('L2 · Ende');
    expect(screen.getByRole('link', { name: 'Im Rechner öffnen' }).getAttribute('href')).toBe(
      '/?led=sk6812-rgbw-5v&n=152&d=30&c=rgbw&w=50&std=eu&vd=0.4&inj=20.20&lang=de',
    );
  });
});
