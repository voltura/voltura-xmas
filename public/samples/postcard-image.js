// Leave the woodcut border and the cottage at the foot of the card visible.
const woodcut = {
  width: 1120, height: 1380,
  textWidth: 896, textHeight: 930, centerX: 560, centerY: 615,
  inks: { plain: '#493326', bold: '#843d34', italic: '#493326' },
};
// Both landscape images have open sky above the cottage. At night leave room for the moon.
const daylight = {
  width: 1672, height: 941,
  textWidth: 985, textHeight: 256, centerX: 545, centerY: 151,
  inks: { plain: '#172e44', bold: '#542835', italic: '#172e44' },
};
const moonlight = {
  ...daylight, textWidth: 800, centerX: 690,
  inks: { plain: '#fff4da', bold: '#ffe0a5', italic: '#fff4da' },
};

function font(size, style) {
  const weight = style === 'bold' ? 'bold ' : style === 'italic' ? 'italic ' : '';
  return weight + size + 'px Georgia, "Times New Roman", serif';
}

// A word can span formatting boundaries, e.g. **jul**kort.
function tokenize(runs) {
  const tokens = [];
  let word = [];
  for (const { text, style } of runs) {
    for (const part of text.match(/\r\n|[\r\n]|[^\S\r\n]+|\S+/gu) ?? []) {
      if (part.trim()) {
        word.push({ text: part, style });
        continue;
      }
      if (word.length) tokens.push(word);
      word = [];
      if (part.includes('\n') || part.includes('\r')) tokens.push('\n');
    }
  }
  if (word.length) tokens.push(word);
  return tokens;
}

function layout(ctx, tokens, size, textWidth) {
  const lines = [];
  let line = { parts: [], width: 0 };
  const measure = part => {
    ctx.font = font(size, part.style);
    return ctx.measureText(part.text).width;
  };
  const space = { text: ' ', style: 'plain' };
  const spaceWidth = measure(space);
  function append(part, advance) {
    const last = line.parts.at(-1);
    if (last && last.style === part.style) last.text += part.text;
    else line.parts.push({ ...part });
    line.width += advance;
  }
  function nextLine() {
    lines.push(line);
    line = { parts: [], width: 0 };
  }
  for (const word of tokens) {
    if (word === '\n') {
      nextLine();
      continue;
    }
    const wordWidth = word.reduce((sum, part) => sum + measure(part), 0);
    if (line.parts.length && line.width + spaceWidth + wordWidth > textWidth) nextLine();
    if (line.parts.length) append(space, spaceWidth);
    if (wordWidth <= textWidth) {
      for (const part of word) append(part, measure(part));
      continue;
    }
    // Split an oversized word at grapheme boundaries so joined emoji stay whole.
    const segmenter = typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null;
    for (const part of word) {
      const letters = segmenter
        ? Array.from(segmenter.segment(part.text), result => result.segment)
        : Array.from(part.text);
      for (const letter of letters) {
        const piece = { text: letter, style: part.style };
        const advance = measure(piece);
        if (line.parts.length && line.width + advance > textWidth) nextLine();
        append(piece, advance);
      }
    }
  }
  if (line.parts.length) nextLine();
  return lines;
}

function drawPaper(ctx) {
  const { width, height } = woodcut;
  ctx.fillStyle = '#f6e5c6';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#976d43';
  ctx.lineWidth = 3;
  for (const inset of [36, 45]) ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.fillStyle = '#804034';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '48px Georgia, serif';
  for (const y of [120, height - 86]) ctx.fillText('✧  ✦  ✧', width / 2, y);
}

export function drawPostcard(canvas, runs, artwork, background = 'woodcut') {
  const scene = background === 'calendar-night' ? moonlight : background === 'calendar-day' ? daylight : woodcut;
  const { width, height, centerX, centerY, textWidth, textHeight, inks } = scene;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  if (artwork) ctx.drawImage(artwork, 0, 0, width, height);
  else if (scene === woodcut) drawPaper(ctx);
  else {
    ctx.fillStyle = scene === moonlight ? '#18304f' : '#b7d1e8';
    ctx.fillRect(0, 0, width, height);
  }
  let tokens = tokenize(runs);
  // For unusually tall greetings, reflow the words instead of shrinking them to a speck.
  const maxLineBreaks = scene === woodcut ? 14 : 6;
  if (tokens.filter(token => token === '\n').length > maxLineBreaks) {
    tokens = tokens.filter(token => token !== '\n');
  }
  let size = 108;
  let lines = layout(ctx, tokens, size, textWidth);
  const writtenLines = tokens.filter(token => token === '\n').length + 1;
  function fits(count, fontSize) {
    // Keep short signatures together when a modest reduction avoids a wrap.
    return count * fontSize * 1.3 <= textHeight &&
      (writtenLines > 4 || count <= writtenLines || fontSize <= 80);
  }
  if (!fits(lines.length, size)) {
    let low = 12;
    let high = size - 1;
    while (low < high) {
      const candidate = Math.ceil((low + high) / 2);
      if (fits(layout(ctx, tokens, candidate, textWidth).length, candidate)) low = candidate;
      else high = candidate - 1;
    }
    size = low;
    lines = layout(ctx, tokens, size, textWidth);
  }
  const lineHeight = size * 1.3;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    const advances = line.parts.map(part => {
      ctx.font = font(size, part.style);
      return ctx.measureText(part.text).width;
    });
    let x = centerX - advances.reduce((sum, advance) => sum + advance, 0) / 2;
    const y = centerY + (index - (lines.length - 1) / 2) * lineHeight;
    line.parts.forEach((part, partIndex) => {
      ctx.font = font(size, part.style);
      ctx.fillStyle = inks[part.style] ?? inks.plain;
      ctx.fillText(part.text, x, y);
      x += advances[partIndex];
    });
  });
}
