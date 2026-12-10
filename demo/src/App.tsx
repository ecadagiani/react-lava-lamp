import { Leva } from 'leva';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { LavaLamp, type LavaLampMode } from 'react-lava-lamp';

import { isDark } from './colors.ts';
import { ModeSwitch } from './ModeSwitch.tsx';
import { URL_OPTIONS, writeModeParam } from './params.ts';
import { toJsx } from './toJsx.ts';
import { COPY_EVENT, useDemoControls } from './useDemoControls.ts';
import { useRenderer } from './useRenderer.ts';

const REPOSITORY = 'https://github.com/ecadagiani/react-lava-lamp';
/** On a narrow screen, the open panel would hide the lamp: it starts collapsed there. */
const IS_NARROW_SCREEN = window.matchMedia('(max-width: 767px)').matches;

function App() {
  const [notice, setNotice] = useState<string>();
  const [mode, setMode] = useState<LavaLampMode>(URL_OPTIONS.mode ?? 'auto');
  const lampRef = useRef<HTMLDivElement>(null);
  const renderer = useRenderer(lampRef);

  const { background, props } = useDemoControls(mode);
  const dark = isDark(background);

  const changeMode = (next: LavaLampMode) => {
    setMode(next);
    writeModeParam(next);
  };

  // the copy button of the panel asks for the code of the current props
  useEffect(
    function listenToTheCopyButton() {
      const copy = () => {
        const code = toJsx(props);
        navigator.clipboard.writeText(code).then(
          () => {
            setNotice('Props copied as JSX');
          },
          () => {
            console.info(code);
            setNotice('The browser refused the clipboard: the code is in the console');
          },
        );
      };
      window.addEventListener(COPY_EVENT, copy);
      return function stopListening() {
        window.removeEventListener(COPY_EVENT, copy);
      };
    },
    [props],
  );

  useEffect(
    function hideTheNoticeSoon() {
      if (notice === undefined) return undefined;
      const timeout = setTimeout(() => {
        setNotice(undefined);
      }, 2500);
      return function keepTheNotice() {
        clearTimeout(timeout);
      };
    },
    [notice],
  );

  return (
    <div className="page" style={{ '--page': background, '--ink': dark ? '#f4f1ec' : '#1d1b19' } as CSSProperties}>
      <Leva
        collapsed={IS_NARROW_SCREEN}
        hidden={!URL_OPTIONS.panel}
        theme={{ sizes: { controlWidth: '150px', rootWidth: '320px' } }}
      />
      {/* the lamp fills the fixed layer behind the content */}
      <div className="lamp" ref={lampRef}>
        <LavaLamp {...props} />
      </div>
      {URL_OPTIONS.content && (
        <main className="content">
          <h1>react-lava-lamp</h1>
          <p>A transparent lava lamp background for React: meta-balls in 3D, with a 2D fallback.</p>
          <p className="links">
            <code>npm install react-lava-lamp</code>
            <a href={REPOSITORY}>GitHub</a>
            <a href={`${REPOSITORY}#readme`}>Documentation</a>
          </p>
        </main>
      )}
      {URL_OPTIONS.panel && (
        <div className="dock">
          <p className="notice" aria-live="polite">
            {notice}
          </p>
          <ModeSwitch mode={mode} onChange={changeMode} renderer={renderer} />
        </div>
      )}
    </div>
  );
}

export default App;
