export type Tone = 'keyword' | 'string' | 'comment' | 'number' | 'mark' | 'plain';

const PATTERN =
  /(\/\/.*$)|('[^']*'|`[^`]*`)|\b(export|default|async|function|await|const|return|new|for|of|if|interface|yield|true|false|fn|assert|test(?= '))\b|\b(\d+)\b|([{}()[\].,;:=<>|?*!/]+)/g;
const TONES: Tone[] = ['comment', 'string', 'keyword', 'number', 'mark'];

/** Splits one line of code into colored pieces. Just enough for the snippets on this site */
export function highlight(line: string): { text: string; tone: Tone }[] {
  const out: { text: string; tone: Tone }[] = [];
  let at = 0;
  for (const match of line.matchAll(PATTERN)) {
    if (match.index > at) out.push({ text: line.slice(at, match.index), tone: 'plain' });
    out.push({ text: match[0], tone: TONES[match.slice(1).findIndex((group) => group !== undefined)] });
    at = match.index + match[0].length;
  }
  if (at < line.length) out.push({ text: line.slice(at), tone: 'plain' });
  return out;
}
