function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const tilePoints = { J: 3, U: 2, L: 1, N: 1, T: 1 };

function letterTile(tag, letter) {
  const tile = element(tag, 'ord-tile', letter);
  const points = element('small', '', String(tilePoints[letter]));
  points.setAttribute('aria-hidden', 'true');
  tile.append(points);
  return tile;
}

export function ord(root, language, signal) {
  const sv = language === 'sv';
  const prompt = element('p', 'sample-prompt', sv ? 'En högtid i december. Vilken bokstav saknas?' : 'Which letter completes the Swedish word for Christmas?');
  const board = element('div', 'sample-surface ord-board');
  board.setAttribute('role', 'img');
  board.setAttribute('aria-label', sv ? 'J, U, tom ruta' : 'J, U, empty square');
  const blank = element('span', 'ord-space', '·');
  board.append(letterTile('span', 'J'), letterTile('span', 'U'), blank);
  const rack = element('div', 'sample-actions ord-rack');
  const status = element('p', 'sample-status');
  status.setAttribute('role', 'status');
  let complete = false;
  for (const letter of ['N', 'L', 'T']) {
    const tile = letterTile('button', letter);
    tile.type = 'button';
    tile.setAttribute('aria-label', letter);
    tile.addEventListener('click', () => {
      if (complete) return;
      if (letter !== 'L') {
        status.textContent = sv ? 'Prova en annan bricka.' : 'Try another tile.';
        return;
      }
      complete = true;
      const placed = letterTile('span', letter);
      placed.classList.add('ord-placed');
      blank.replaceWith(placed);
      board.setAttribute('aria-label', 'JUL');
      for (const choice of rack.children) choice.setAttribute('aria-disabled', 'true');
      const score = tilePoints.J + tilePoints.U + tilePoints.L;
      status.textContent = sv ? 'God jul! JUL ger ' + score + ' poäng.' : 'God jul! JUL scores ' + score + ' points.';
    }, { signal });
    rack.append(tile);
  }
  root.append(prompt, board, rack, status);
}

// Letter faces and five-minute readings from Voltura Text Clock.
const clockFaces = {
  sv: {
    rows: ['KLOCKANTÄRK', 'FEMYISTIONI', 'KVARTQIENZO', 'TJUGOLIVIPM', 'ÖVERKAMHALV', 'ETTUSVLXTVÅ', 'TREMYKYFYRA', 'FEMSFLORSEX', 'SJUÅTTAINIO', 'TIOELVATOLV'],
    intro: 'KLOCKAN ÄR',
    readings: ['', 'FEM ÖVER', 'TIO ÖVER', 'KVART ÖVER', 'TJUGO ÖVER', 'FEM I HALV', 'HALV', 'FEM ÖVER HALV', 'TJUGO I', 'KVART I', 'TIO I', 'FEM I'],
    hours: 'TOLV ETT TVÅ TRE FYRA FEM SEX SJU ÅTTA NIO TIO ELVA'.split(' '),
  },
  en: {
    rows: ['ITLISASTIME', 'ACQUARTERDC', 'TWENTYFIVEX', 'HALFBTENFTO', 'PASTERUNINE', 'ONESIXTHREE', 'FOURFIVETWO', 'EIGHTELEVEN', 'SEVENTWELVE', 'TENSEOCLOCK'],
    intro: 'IT IS',
    readings: ['', 'FIVE PAST', 'TEN PAST', 'QUARTER PAST', 'TWENTY PAST', 'TWENTY FIVE PAST', 'HALF PAST', 'TWENTY FIVE TO', 'TWENTY TO', 'QUARTER TO', 'TEN TO', 'FIVE TO'],
    hours: 'TWELVE ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ELEVEN'.split(' '),
  },
};

function showTime(grid, date, language) {
  const sv = language === 'sv';
  const face = clockFaces[language];
  const rounded = Math.round(date.getMinutes() / 5);
  const step = rounded % 12;
  const hour = date.getHours() + Number(rounded > (sv ? 4 : 6));
  const words = [face.intro, face.readings[step]].filter(Boolean).join(' ').split(' ');
  const hourWord = face.hours[hour % 12];
  const oclock = !sv && step === 0;
  const phrase = [...words, hourWord, ...(oclock ? ["O'CLOCK"] : [])].join(' ');
  if (grid.getAttribute('aria-label') === phrase) return;
  grid.lang = language;
  grid.setAttribute('aria-label', phrase);
  const lit = face.rows.map(row => Array(row.length).fill(false));
  function lightWord(word, start, end) {
    for (let row = start; row <= end; row++) {
      const col = sv ? face.rows[row].lastIndexOf(word) : face.rows[row].indexOf(word);
      if (col === -1) continue;
      lit[row].fill(true, col, col + word.length);
      return row;
    }
    return start;
  }
  let row = 0;
  for (const word of words) row = lightWord(word, row, 4);
  lightWord(hourWord, sv ? 5 : 4, 9);
  if (oclock) lightWord('OCLOCK', 9, 9);
  const rows = face.rows.map((letters, row) => {
    const line = element('span', 'clock-row');
    for (let col = 0; col < letters.length; col++) {
      line.append(element(lit[row][col] ? 'strong' : 'span', '', letters[col]));
    }
    return line;
  });
  grid.replaceChildren(...rows);
}

export function clock(root, language, signal) {
  const grid = element('div', 'sample-surface clock-grid');
  grid.setAttribute('role', 'img');
  let selected = language;
  const controls = element('div', 'sample-actions clock-languages');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', language === 'sv' ? 'Klockans språk' : 'Clock language');
  const languages = [['sv', 'Svenska'], ['en', 'English']];
  for (const [code, label] of languages) {
    const button = element('button', '', label);
    button.type = 'button';
    button.lang = code;
    button.setAttribute('aria-pressed', String(code === selected));
    button.addEventListener('click', () => {
      selected = code;
      for (const choice of controls.children) choice.setAttribute('aria-pressed', String(choice.lang === selected));
      showTime(grid, new Date(), selected);
    }, { signal });
    controls.append(button);
  }
  root.append(grid, controls);
  let timer;
  function tick() {
    if (signal.aborted) return;
    const now = new Date();
    showTime(grid, now, selected);
    timer = setTimeout(tick, 60_000 - now.getTime() % 60_000);
  }
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  tick();
}
