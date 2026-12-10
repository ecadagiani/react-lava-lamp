// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import LavaLamp, { LavaLamp2D } from './index.js';

describe('server rendering', () => {
  it('imports and renders without a window: an empty container, that the browser fills once it hydrates', () => {
    expect(typeof window).toBe('undefined');

    const html = renderToString(<LavaLamp className="lamp" />);
    const html2D = renderToString(<LavaLamp2D />);

    expect(html).toBe('<div class="lamp" style="inset:0;overflow:hidden;pointer-events:none;position:absolute"></div>');
    expect(html2D).toContain('position:absolute');
    expect(html2D).not.toContain('filter');
  });
});
