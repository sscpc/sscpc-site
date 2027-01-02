/* js/data.js must be DATA only: "const NAME = value;" lines. Anything that could run code is refused. */
const TOKENS = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
function isPlainData(code) {
  if (typeof code !== 'string') return false;
  const bare = code.replace(TOKENS, m => (m[0] === '/' ? ' ' : '0'))
    .replace(/\bconst\s+[A-Z][A-Z0-9_]*\s*=/g, ' ')          /* the only assignments allowed */
    .replace(/-?\b\d+(\.\d+)?([eE][+-]?\d+)?\b/g, '0')
    .replace(/\b[A-Za-z_]\w*\s*:/g, '0:')                    /* unquoted keys */
    .replace(/\b(true|false|null)\b/g, '0');
  return /^[\s0\[\]{}:,;-]*$/.test(bare);
}
module.exports = { isPlainData };
