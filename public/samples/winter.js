export function week(root, language, signal) {
  const swedish = language === 'sv';
  root.innerHTML = `
    <div class="sample-surface week-sheet">
      <label class="week-picker">
        <span>${swedish ? 'Välj ett datum' : 'Choose a date'}</span>
        <input type="date" min="0001-01-01" max="9999-12-31" value="2026-12-24">
      </label>
      <output class="week-stamp" aria-live="polite"></output>
    </div>`;
  const picker = root.querySelector('input');
  const stamp = root.querySelector('output');

  function update() {
    const thursday = picker.valueAsDate;
    if (!thursday || !picker.validity.valid) {
      stamp.textContent = '—';
      return;
    }
    // ISO weeks belong to the year containing their Thursday.
    const weekday = thursday.getUTCDay() || 7;
    thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);
    const weekYear = thursday.getUTCFullYear();
    const januaryFirst = new Date(thursday);
    januaryFirst.setUTCMonth(0, 1);
    const number = Math.floor((thursday - januaryFirst) / (7 * 86_400_000)) + 1;
    stamp.textContent = (swedish ? 'Vecka ' : 'Week ') + number + ' · ' + weekYear;
  }

  picker.addEventListener('input', update, { signal });
  update();
}

export function worlds(root, language, signal) {
  const swedish = language === 'sv';
  root.innerHTML = `
    <div class="sample-surface worlds-window">
      <div class="worlds-landscape" role="img" aria-label="${swedish ? 'En röd stuga och en julgran i snön' : 'A red cottage and a Christmas tree in the snow'}"></div>
      <label class="worlds-light">
        <span>${swedish ? 'Låt kvällen falla' : 'Let evening fall'}</span>
        <input type="range" min="0" max="100" value="0">
        <span class="worlds-endpoints" aria-hidden="true">
          <span>${swedish ? 'Dag' : 'Day'}</span><span>${swedish ? 'Natt' : 'Night'}</span>
        </span>
      </label>
    </div>`;
  const slider = root.querySelector('input');
  const scene = root.querySelector('.worlds-landscape');

  function update() {
    const night = slider.valueAsNumber;
    scene.style.setProperty('--worlds-night', night / 100);
    const description = night === 0 ? (swedish ? 'Dag' : 'Daylight')
      : night === 100 ? (swedish ? 'Natt' : 'Night')
      : (swedish ? night + ' procent mot natt' : night + '% toward night');
    slider.setAttribute('aria-valuetext', description);
  }

  slider.addEventListener('input', update, { signal });
  update();
}
