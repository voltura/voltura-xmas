import { chimney, drawChimneySmoke, drawSnowGlints } from '../effects.js';

const mediaBase = 'https://worlds.voltura.se/assets/';
const christmas = 'swedish_christmas';
const sceneGroups = [
  ['', [
    [christmas, 'Swedish Christmas', 'Svensk jul', '0.6.14-glints'],
    ['aurora', 'Aurora'],
    ['orbit', 'Orbit'],
    ['smoke', 'Smoke'],
    ['bloom', 'Bloom'],
    ['silk', 'Silk'],
    ['eclipse', 'Eclipse'],
    ['lattice', 'Lattice'],
    ['drift', 'Drift'],
    ['contour', 'Contour'],
    ['plastic_metal', 'Plastic metal'],
    ['ripples', 'Ripples'],
    ['forest_water', 'Forest Water', '', '0.5.0'],
    ['tropical_paradise', 'Tropical Paradise', '', '0.5.0'],
    ['tropical_island', 'Tropical Island', '', '0.5.0'],
  ]],
  ['Solar System', [
    ['solar_system_journey', 'Solar System Journey', 'Resa genom solsystemet', '0.6.5'],
    ['sun', 'Sun', 'Solen'],
    ['mercury', 'Mercury', 'Merkurius'],
    ['venus', 'Venus'],
    ['earth', 'Earth', 'Jorden'],
    ['moon', 'Moon', 'Månen'],
    ['mars', 'Mars'],
    ['jupiter', 'Jupiter'],
    ['saturn', 'Saturn', 'Saturnus'],
    ['uranus', 'Uranus'],
    ['neptune', 'Neptune', 'Neptunus'],
    ['pluto', 'Pluto'],
  ]],
];
const scenes = sceneGroups.flatMap(([, entries]) => entries);

export function worlds(root, language, signal) {
  const swedish = language === 'sv';
  const print = (sv, en) => swedish ? sv : en;
  const previous = print('Föregående scen', 'Previous scene');
  const next = print('Nästa scen', 'Next scene');
  root.innerHTML = `
    <div class="sample-surface worlds-window">
      <div class="worlds-browse">
        <label class="worlds-picker">
          <span>${print('Välj en värld', 'Choose a world')}</span>
          <select></select>
        </label>
        <div class="worlds-navigation">
          <button type="button" class="worlds-previous" aria-label="${previous}" title="${previous}">&lt;</button>
          <button type="button" class="worlds-next" aria-label="${next}" title="${next}">&gt;</button>
        </div>
      </div>
      <div class="worlds-stage">
        <div class="worlds-landscape" role="img" aria-label="${print('En röd stuga och en julgran i snön', 'A red cottage and a Christmas tree in the snow')}">
          <canvas class="worlds-effects" width="640" height="360" aria-hidden="true"></canvas>
        </div>
        <div class="worlds-animation" hidden></div>
      </div>
      <div class="worlds-christmas">
        <label class="worlds-light">
          <span>${print('Låt kvällen falla', 'Let evening fall')}</span>
          <input type="range" min="0" max="100" value="0">
          <span class="worlds-endpoints" aria-hidden="true">
            <span>${print('Dag', 'Day')}</span><span>${print('Natt', 'Night')}</span>
          </span>
        </label>
        <button type="button" class="worlds-mode"></button>
      </div>
      <p class="worlds-status sample-status" role="status"></p>
    </div>`;
  const picker = root.querySelector('select');
  const slider = root.querySelector('input');
  const landscape = root.querySelector('.worlds-landscape');
  const effects = root.querySelector('.worlds-effects');
  const context = effects.getContext('2d');
  const { width, height } = effects;
  const mapX = x => width * x;
  const animation = root.querySelector('.worlds-animation');
  const christmasControls = root.querySelector('.worlds-christmas');
  const light = root.querySelector('.worlds-light');
  const mode = root.querySelector('.worlds-mode');
  const status = root.querySelector('.worlds-status');
  let video;
  let effectsFrame;
  let playChristmas = false;

  for (const [group, entries] of sceneGroups) {
    const options = entries.map(([id, en, sv]) => new Option(print(sv || en, en), id));
    if (group) {
      const solar = document.createElement('optgroup');
      solar.label = print('Solsystemet', group);
      solar.append(...options);
      picker.append(solar);
    } else {
      picker.append(...options);
    }
  }

  function updateLight() {
    const night = slider.valueAsNumber;
    landscape.style.setProperty('--worlds-night', night / 100);
    const description = night === 0 ? print('Dag', 'Daylight')
      : night === 100 ? print('Natt', 'Night')
      : print(night + ' procent mot natt', night + '% toward night');
    slider.setAttribute('aria-valuetext', description);
  }

  function stopVideo() {
    if (!video) return;
    const clip = video;
    video = undefined;
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
    clip.remove();
  }

  function animateLandscape(ms) {
    const daylight = 1 - slider.valueAsNumber / 100;
    const time = ms / 1000;
    context.clearRect(0, 0, width, height);
    drawChimneySmoke(context, mapX(chimney.x), height * chimney.y, width, time, daylight);
    drawSnowGlints(context, mapX, height, width, time, daylight);
    effectsFrame = requestAnimationFrame(animateLandscape);
  }

  function renderScene() {
    const [id, , , version = '0.1.10'] = scenes[picker.selectedIndex];
    const name = picker.selectedOptions[0].text;
    const isChristmas = id === christmas;
    const showLandscape = isChristmas && !playChristmas;
    cancelAnimationFrame(effectsFrame);
    stopVideo();
    animation.replaceChildren();
    status.textContent = '';
    landscape.hidden = !showLandscape;
    animation.hidden = showLandscape;
    christmasControls.hidden = !isChristmas;
    light.hidden = !showLandscape;
    mode.textContent = showLandscape
      ? print('Spela animation', 'Play animation')
      : print('Visa dag och natt', 'Show day and night');
    if (showLandscape) {
      if (context) effectsFrame = requestAnimationFrame(animateLandscape);
      return;
    }

    const clip = document.createElement('video');
    video = clip;
    const suffix = '?v=' + version;
    clip.poster = isChristmas ? '/assets/night.jpg?v=0.6.14' : mediaBase + id + '.jpg' + suffix;
    clip.setAttribute('aria-label', name);
    clip.controls = true;
    clip.defaultMuted = true;
    clip.muted = true;
    clip.playsInline = true;
    clip.loop = true;
    clip.autoplay = true;
    clip.addEventListener('error', () => {
      if (video !== clip) return;
      const image = new Image();
      image.src = clip.poster;
      image.alt = name;
      stopVideo();
      animation.append(image);
      status.textContent = print('Animationen kunde inte spelas.', 'The animation could not play.');
    }, { once: true });
    clip.src = mediaBase + id + '.mp4' + suffix;
    animation.append(clip);
    void clip.play().catch(() => {});
  }

  function chooseScene(index) {
    picker.selectedIndex = (index + scenes.length) % scenes.length;
    playChristmas = picker.value === christmas;
    renderScene();
  }

  picker.addEventListener('change', () => chooseScene(picker.selectedIndex), { signal });
  root.querySelector('.worlds-previous').addEventListener('click', () => chooseScene(picker.selectedIndex - 1), { signal });
  root.querySelector('.worlds-next').addEventListener('click', () => chooseScene(picker.selectedIndex + 1), { signal });
  slider.addEventListener('input', updateLight, { signal });
  mode.addEventListener('click', () => {
    playChristmas = !playChristmas;
    renderScene();
  }, { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(effectsFrame);
    stopVideo();
  }, { once: true });
  updateLight();
  renderScene();
}
