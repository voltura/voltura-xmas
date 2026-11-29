import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawPostcard } from '../public/samples/postcard-image.js';

function recordingCanvas() {
  const images = [];
  const labels = [];
  const context = {
    drawImage(...args) { images.push(args); },
    fillText(value) { labels.push(value); },
    strokeText(value) { labels.push(value); },
    measureText(value) { return { width: Array.from(value).length * 15 }; },
    fillRect() {},
  };
  return { canvas: { width: 0, height: 0, getContext: () => context }, images, labels };
}

test('switches the same postcard between full landscape photos and the woodcut', () => {
  const { canvas, images, labels } = recordingCanvas();
  const message = 'Snölyktan';
  const runs = [{ text: message, style: 'bold' }];
  for (const [background, name, width, height] of [
    ['woodcut', 'reveal-woodcut-day.jpg', 560, 690],
    ['calendar-day', 'day.jpg', 1672, 941],
    ['calendar-night', 'night.jpg', 1672, 941],
    ['woodcut', 'reveal-woodcut-day.jpg', 560, 690],
  ]) {
    images.length = 0;
    labels.length = 0;
    const art = { src: '/assets/' + name, naturalWidth: width, naturalHeight: height };
    drawPostcard(canvas, runs, art, background);
    assert.equal(images.length, 1, background);
    const [source, ...coords] = images[0];
    assert.equal(source, art);
    // Canvas accepts an optional source rectangle followed by the destination.
    if (coords.length === 8) assert.deepEqual(coords.slice(0, 4), [0, 0, width, height]);
    assert.deepEqual(coords.slice(-4), [0, 0, canvas.width, canvas.height]);
    assert(Math.abs(canvas.width - canvas.height * width / height) < 1, background);
    assert.deepEqual([...new Set(labels)], [message], background);
  }
});

test('a failed landscape image introduces no lettering into an empty postcard', () => {
  const { canvas, images, labels } = recordingCanvas();
  for (const mode of ['calendar-day', 'calendar-night']) {
    drawPostcard(canvas, [], null, mode);
    assert.deepEqual(images, []);
    assert.deepEqual(labels, [], mode);
  }
});
