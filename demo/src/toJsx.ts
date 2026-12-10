import type { LavaLampProps } from 'react-lava-lamp';

/** A value as it would be written in JSX code. */
function toCode(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return `[${value.map(toCode).join(', ')}]`;
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value).filter(([, entry]) => entry !== undefined);
    return `{ ${entries.map(([key, entry]) => `${key}: ${toCode(entry)}`).join(', ')} }`;
  }
  return String(value);
}

/** The props as the code of a `<LavaLamp />` element: the props left at their default are left out. */
export function toJsx(props: LavaLampProps): string {
  const lines = Object.entries(props)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => {
      if (typeof value === 'string') return `  ${name}="${value}"`;
      if (name === 'balls' && Array.isArray(value)) {
        return `  balls={[\n${value.map((ball) => `    ${toCode(ball)},`).join('\n')}\n  ]}`;
      }
      return `  ${name}={${toCode(value)}}`;
    });
  return lines.length > 0 ? `<LavaLamp\n${lines.join('\n')}\n/>` : '<LavaLamp />';
}
