import { type CalcState, defaultState, queryToState, stateToQuery } from './state';

export function initialState(search: string, northAmerica: boolean): CalcState {
  return queryToState(search, defaultState(northAmerica ? 'us' : 'eu'));
}

/** keeps ?lang=… and the hash, replaces the calculation parameters */
export function buildUrl(s: CalcState, loc: { pathname: string; search: string; hash: string }): string {
  const lang = new URLSearchParams(loc.search).get('lang');
  const q = new URLSearchParams(stateToQuery(s));
  if (lang) q.set('lang', lang);
  const qs = q.toString();
  return `${loc.pathname}${qs ? `?${qs}` : ''}${loc.hash}`;
}
