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
