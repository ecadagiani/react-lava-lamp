import { useId, useSyncExternalStore } from 'react';
import { canUseWebGL, type LavaLampMode } from 'react-lava-lamp';

import { MODES } from './params.ts';
import type { Renderer } from './useRenderer.ts';

/** Each mode: its name, what it draws in a few words, and in a sentence. */
const OPTIONS: Record<LavaLampMode, { description: string; label: string; summary: string }> = {
  auto: {
    description: '3D when the browser has WebGL 2, 2D otherwise or if the 3D scene fails.',
    label: 'Auto',
    summary: '3D, else 2D',
  },
  '3d': {
    description: 'Always tries 3D, without the WebGL check. Falls back to 2D on an error.',
    label: '3D',
    summary: 'forced',
  },
  '2d': {
    description: 'Always 2D: CSS blobs and an SVG filter. three.js is never downloaded.',
    label: '2D',
    summary: 'forced',
  },
};

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeToReducedMotion = (onChange: () => void) => {
  REDUCED_MOTION.addEventListener('change', onChange);
  return () => {
    REDUCED_MOTION.removeEventListener('change', onChange);
  };
};
const getReducedMotion = () => REDUCED_MOTION.matches;

/** What the lamp draws now, and why: `tone` tells a renderer that differs from the chosen mode. */
type Status = { reason: string; title: string; tone: 'fallback' | 'idle' | 'ok' };

function describe(mode: LavaLampMode, renderer: Renderer, reducedMotion: boolean): Status {
  if (renderer === 'nothing') {
    return reducedMotion
      ? { reason: 'your system asks for reduced motion', title: 'Nothing drawn', tone: 'idle' }
      : { reason: 'downloading three.js', title: 'Loading 3D…', tone: 'idle' };
  }
  if (renderer === '3D') {
    return {
      reason: mode === 'auto' ? 'WebGL 2 is available' : 'forced',
      title: 'Now drawing in 3D',
      tone: 'ok',
    };
  }
  if (mode === '2d') return { reason: 'forced, without three.js', title: 'Now drawing in 2D', tone: 'ok' };
  return {
    reason: canUseWebGL() ? 'the 3D scene failed to start' : 'no WebGL 2 in this browser',
    title: 'Now drawing in 2D, as a fallback',
    tone: 'fallback',
  };
}

type ModeSwitchProps = {
  mode: LavaLampMode;
  onChange: (mode: LavaLampMode) => void;
  renderer: Renderer;
};

/**
 * The three modes of the lamp as a segmented control (radio buttons), what the chosen one does, and the renderer that
 * draws now: a fallback to 2D shows here.
 */
export function ModeSwitch({ mode, onChange, renderer }: ModeSwitchProps) {
  const id = useId();
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotion);
  const status = describe(mode, renderer, reducedMotion);

  return (
    <fieldset className="mode" aria-describedby={`${id}-description ${id}-status`}>
      <legend className="mode-legend">
        Renderer <code>mode</code>
      </legend>
      <div className="mode-options">
        {MODES.map((option) => (
          <label className="mode-option" key={option}>
            <input
              checked={mode === option}
              name={`${id}-mode`}
              onChange={() => {
                onChange(option);
              }}
              type="radio"
              value={option}
            />
            <span className="mode-label">{OPTIONS[option].label}</span>
            <span className="mode-summary">{OPTIONS[option].summary}</span>
          </label>
        ))}
      </div>
      <p className="mode-description" id={`${id}-description`}>
        {OPTIONS[mode].description}
      </p>
      <p className="mode-status" data-tone={status.tone} id={`${id}-status`} role="status">
        <span className="mode-dot" aria-hidden="true" />
        <span>
          <strong>{status.title}</strong>: {status.reason}
        </span>
      </p>
    </fieldset>
  );
}
