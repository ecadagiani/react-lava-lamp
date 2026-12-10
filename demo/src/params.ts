/**
 * The options of the page in its URL, to share or capture a given setup: `?panel=0` hides the panel, `?content=0`
 * the text, `?mode=2d` picks the renderer, `?balls=8` the number of balls.
 */
const params = new URLSearchParams(window.location.search);

/** The modes of the lamp, in the order of the mode switch. */
export const MODES = ['auto', '3d', '2d'] as const;
type Mode = (typeof MODES)[number];

const modeParam = params.get('mode');
const ballsParam = Number(params.get('balls'));

export const URL_OPTIONS = {
  balls: Number.isInteger(ballsParam) && ballsParam > 0 ? ballsParam : undefined,
  content: params.get('content') !== '0',
  mode: MODES.find((mode): mode is Mode => mode === modeParam),
  panel: params.get('panel') !== '0',
};

/** Writes the mode in the URL, without a new history entry, so the address shares the current setup. */
export function writeModeParam(mode: Mode) {
  const url = new URL(window.location.href);
  if (mode === 'auto') url.searchParams.delete('mode');
  else url.searchParams.set('mode', mode);
  window.history.replaceState(window.history.state, '', url);
}
