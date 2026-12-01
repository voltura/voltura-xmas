import { drawPostcard } from './postcard-image.js';
import { canSharePostcard, sharePostcard } from './postcard-share.js';

function greetingRuns(source) {
  const runs = [];
  let position = 0;
  for (const match of source.matchAll(/\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*/g)) {
    if (position < match.index) runs.push({ text: source.slice(position, match.index), style: 'plain' });
    runs.push(match[1] === undefined ? { text: match[2], style: 'italic' } : { text: match[1], style: 'bold' });
    position = match.index + match[0].length;
  }
  if (position < source.length) runs.push({ text: source.slice(position), style: 'plain' });
  return runs;
}

const backgrounds = [
  { id: 'woodcut', src: '/assets/reveal-woodcut-day.jpg', sv: 'Träsnitt', en: 'Woodcut' },
  { id: 'calendar-day', src: '/assets/day.jpg?v=0.6.14', sv: 'Vinterdag', en: 'Winter day' },
  { id: 'calendar-night', src: '/assets/night.jpg?v=0.6.14', sv: 'Vinternatt', en: 'Winter night' },
];

async function loadArtwork(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

export function greeting(root, language, signal) {
  const sv = language === 'sv';
  const initial = sv ? '**God jul**\nönskar *Joakim*' : '**Merry Christmas**\nfrom *Joakim*';
  const filename = sv ? 'julkort.png' : 'christmas-postcard.png';
  let background = backgrounds[0];
  const images = new Map();

  root.innerHTML = '<output class="greeting-card" aria-live="off"><canvas role="img" width="1120" height="1380"></canvas></output>' +
    '<fieldset class="greeting-backgrounds"><legend></legend><div class="greeting-options"></div></fieldset>' +
    '<label class="greeting-editor" hidden><span></span><textarea id="greeting-markdown" rows="3" maxlength="240"></textarea></label>' +
    '<div class="sample-actions greeting-actions"><button type="button"></button><button type="button" disabled></button><a hidden></a></div>' +
    '<p class="sample-status" role="status"></p>';
  const preview = root.querySelector('output');
  const canvas = root.querySelector('canvas');
  const label = root.querySelector('.greeting-editor');
  const editor = root.querySelector('textarea');
  const [write, share] = root.querySelectorAll('button');
  const save = root.querySelector('a');
  const status = root.querySelector('[role=status]');
  root.querySelector('legend').textContent = sv ? 'Bakgrund' : 'Background';
  const options = root.querySelector('.greeting-options');
  for (const choice of backgrounds) {
    const option = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'postcard-background';
    radio.value = choice.id;
    radio.checked = choice === background;
    const thumb = document.createElement('span');
    thumb.className = 'greeting-swatch';
    thumb.style.backgroundImage = 'url("' + choice.src + '")';
    option.append(radio, thumb, choice[language]);
    options.append(option);
    radio.addEventListener('change', () => {
      background = choice;
      void update();
    }, { signal });
  }
  preview.htmlFor.add(editor.id);
  label.querySelector('span').textContent = sv ? 'Din hälsning i Markdown' : 'Your greeting in Markdown';
  write.textContent = sv ? 'Skriv en egen julhälsning' : 'Write your own Christmas greeting';
  share.textContent = sv ? 'Dela julkortet' : 'Share postcard';
  save.textContent = sv ? 'Spara julkortet som bild' : 'Save postcard image';
  save.download = filename;
  editor.value = initial;

  let revision = 0;
  let pngUrl = '';
  let file = null;
  let sharing = false;
  let saveOnly = false;
  let encodeTimer;
  function clearExport() {
    clearTimeout(encodeTimer);
    if (pngUrl) URL.revokeObjectURL(pngUrl);
    pngUrl = '';
    file = null;
    save.removeAttribute('href');
    save.setAttribute('aria-disabled', 'true');
    share.disabled = true;
  }
  signal.addEventListener('abort', clearExport, { once: true });

  async function update() {
    const version = ++revision;
    const current = () => !signal.aborted && revision === version;
    clearExport();
    const runs = greetingRuns(editor.value);
    const text = runs.map(run => run.text).join('');
    canvas.setAttribute('aria-label', text || (sv ? 'Tomt julkort' : 'Blank postcard'));
    status.textContent = '';
    try {
      const choice = background;
      if (!images.has(choice.src)) {
        images.set(choice.src, loadArtwork(choice.src).catch(() => {
          images.delete(choice.src);
          return null;
        }));
      }
      const image = await images.get(choice.src);
      if (!current()) return;
      if (!image && choice.id !== 'woodcut') {
        preview.hidden = true;
        status.textContent = sv ? 'Bakgrunden kunde inte laddas. Välj en annan bakgrund.' : 'Couldn’t load this background. Choose another one.';
        return;
      }
      drawPostcard(canvas, runs, image, choice.id);
      preview.classList.toggle('greeting-landscape', choice.id !== 'woodcut');
      preview.hidden = false;
      if (!text.trim()) return;
      // Prepare the latest PNG before a tap, so sharing needs no asynchronous drawing.
      encodeTimer = setTimeout(() => {
        if (!current()) return;
        canvas.toBlob(blob => {
          if (!current()) return;
          if (!blob) { showError(); return; }
          file = typeof File === 'function' ? new File([blob], filename, { type: blob.type }) : null;
          pngUrl = URL.createObjectURL(blob);
          save.href = pngUrl;
          save.removeAttribute('aria-disabled');
          const native = !saveOnly && file && canSharePostcard(file);
          share.hidden = !native;
          share.disabled = sharing || !native;
          save.hidden = Boolean(native);
        }, 'image/png');
      }, 80);
    } catch {
      if (current()) showError();
    }
  }
  function showError() {
    status.textContent = sv ? 'Julkortet kunde inte skapas. Prova att öppna luckan igen.' : 'Couldn’t create the postcard. Try reopening the door.';
  }

  write.addEventListener('click', () => {
    label.hidden = false;
    write.hidden = true;
    editor.focus();
    const start = initial.indexOf('Joakim');
    editor.setSelectionRange(start, start + 'Joakim'.length);
  }, { signal });
  editor.addEventListener('input', update, { signal });
  share.addEventListener('click', async () => {
    if (!file || sharing) return;
    sharing = true;
    share.disabled = true;
    status.textContent = '';
    const outcome = await sharePostcard(file);
    if (signal.aborted) return;
    sharing = false;
    share.disabled = !file;
    if (outcome === 'save') {
      saveOnly = true;
      share.hidden = true;
      save.hidden = false;
      status.textContent = sv ? 'Delning är inte tillgänglig här. Spara bilden och dela den från din enhet.' : 'Sharing is unavailable here. Save the image to share it from your device.';
      save.focus();
    }
  }, { signal });
  void update();
}
