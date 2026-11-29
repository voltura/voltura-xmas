export function places(root, language, signal) {
  const sv = language === 'sv';
  const bakery = sv ? 'Julbyns bageri' : 'Christmas Village Bakery';
  const address = sv ? 'Saffransgränd 5' : '5 Saffron Lane';
  root.innerHTML = `
    <p class="sample-prompt">${sv ? 'Här finns nybakade lussekatter. Spara bageriet på julbyns karta.' : 'Fresh saffron buns! Save the bakery on the Christmas village map.'}</p>
    <div class="places-map" role="img"></div>
    <div class="places-saved" hidden>
      <small>${sv ? 'Sparade platser' : 'Saved places'}</small>
      <strong>${bakery}</strong><span>${address}</span>
    </div>
    <div class="sample-actions"><button type="button"></button></div>
    <p class="sample-status" role="status"></p>`;
  const map = root.querySelector('.places-map');
  map.setAttribute('aria-label', sv ? `${bakery} vid bäcken på bykartan` : `${bakery} by the stream on the village map`);
  const pinLabel = document.createElement('span');
  pinLabel.className = 'places-pin';
  pinLabel.textContent = bakery;
  map.append(pinLabel);
  const saved = root.querySelector('.places-saved');
  const button = root.querySelector('button');
  const status = root.querySelector('[role="status"]');
  button.textContent = sv ? 'Spara bageriet' : 'Save bakery';
  let hasSaved = false;
  button.addEventListener('click', () => {
    const showSaved = saved.hidden;
    saved.hidden = !showSaved;
    map.hidden = showSaved;
    if (showSaved) {
      status.textContent = hasSaved ? '' : (sv ? 'Bageriet är sparat i vykortet.' : 'Bakery saved in this postcard.');
      hasSaved = true;
      button.textContent = sv ? 'Visa på kartan' : 'Show on map';
    } else {
      status.textContent = sv ? `Här är bageriet igen. ${address}.` : `Here’s the bakery again. ${address}.`;
      button.textContent = sv ? 'Till sparade platser' : 'Back to saved places';
    }
  }, { signal });
}

// The project's unit glyphs, mirrored into the other three place-value quadrants.
const digitPaths = ['', 'M0 0H3', 'M0 2H3', 'M0 0L3 2', 'M0 2L3 0',
  'M0 0H3L0 2', 'M3 0V2', 'M0 0H3V2', 'M0 2H3V0', 'M0 0H3V2H0'];

export function monks(root, language, signal) {
  const sv = language === 'sv';
  root.innerHTML = `
    <div class="monks-sample">
      <figure class="monks-paper">
        <svg viewBox="-4 -1 8 8" role="img" fill="none" stroke="currentColor" stroke-width=".19" stroke-linejoin="round" stroke-linecap="round">
          <path d="M0 0V6"/><path/><path transform="scale(-1 1)"/><path transform="translate(0 6) scale(1 -1)"/><path transform="translate(0 6) scale(-1 -1)"/>
        </svg>
        <figcaption></figcaption>
      </figure>
      <div class="monks-controls">
        <label>${sv ? 'Skriv ett tal från 1 till 9999' : 'Enter a number from 1 to 9999'}
          <input type="text" inputmode="numeric" autocomplete="off" value="17">
        </label>
        <div class="sample-actions"><button type="button">24</button><button type="button">2026</button></div>
      </div>
    </div>
    <p class="sample-status" role="status"></p>`;
  const input = root.querySelector('input');
  const glyph = root.querySelector('svg');
  const digits = [...glyph.querySelectorAll('path')].slice(1);
  const caption = root.querySelector('figcaption');
  const status = root.querySelector('[role="status"]');
  function draw() {
    const value = input.value.trim();
    const valid = /^\d{1,4}$/.test(value) && Number(value) > 0;
    glyph.style.visibility = valid ? 'visible' : 'hidden';
    input.setAttribute('aria-invalid', String(!valid && value !== ''));
    if (!valid) {
      caption.textContent = '';
      status.textContent = value === '' ? '' : (sv ? 'Välj ett heltal mellan 1 och 9999.' : 'Choose a whole number between 1 and 9999.');
      return;
    }
    const number = Number(value);
    const parts = String(number).padStart(4, '0').split('').reverse();
    parts.forEach((digit, place) => digits[place].setAttribute('d', digitPaths[Number(digit)]));
    glyph.setAttribute('aria-label', sv ? `Munkarnas siffertecken för ${number}` : `Cistercian numeral for ${number}`);
    caption.textContent = number;
    status.textContent = '';
  }
  input.addEventListener('input', draw, { signal });
  for (const preset of root.querySelectorAll('button')) {
    preset.addEventListener('click', () => {
      input.value = preset.textContent;
      draw();
      status.textContent = sv ? `Visar tecknet för ${input.value}.` : `Showing the numeral for ${input.value}.`;
    }, { signal });
  }
  draw();
}
