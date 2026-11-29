export function folders(root, language, signal) {
  const swedish = language === 'sv';
  const entries = swedish
    ? [
        ['Julrecept', 'Apelsinsocker.txt', 'Riv skalet av en apelsin och blanda med 1 dl strösocker. Strö över nygräddade pannkakor.'],
        ['Önskelistor', 'Till tomten.txt', 'Kära tomten, jag önskar mig ett par röda vantar. Förra årets par passar snögubben nu.'],
      ]
    : [
        ['Recipes', 'Orange sugar.txt', 'Rub the zest of one orange into half a cup of sugar. Sprinkle over warm pancakes.'],
        ['Wish lists', 'Dear Santa.txt', 'Dear Santa, I’d love a pair of red mittens. Last year’s pair fits the snowman now.'],
      ];

  const prompt = document.createElement('p');
  prompt.className = 'sample-prompt';
  prompt.textContent = swedish ? 'Öppna en av tomtens senaste mappar.' : 'Open one of Santa’s recent folders.';
  const menu = document.createElement('div');
  menu.className = 'sample-actions folders-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', swedish ? 'Senaste mappar' : 'Recent folders');
  const preview = document.createElement('div');
  preview.className = 'folders-preview';
  preview.setAttribute('role', 'status');
  preview.setAttribute('aria-atomic', 'true');

  for (const [name, file, excerpt] of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-pressed', 'false');
    menu.append(button);
    button.addEventListener('click', () => {
      for (const item of menu.children) {
        item.setAttribute('aria-pressed', String(item === button));
      }
      if (menu.firstElementChild !== button) {
        const restoreFocus = document.activeElement === button;
        menu.prepend(button);
        if (restoreFocus) button.focus({ preventScroll: true });
      }
      const filename = document.createElement('strong');
      filename.textContent = file;
      const contents = document.createElement('span');
      contents.textContent = excerpt;
      preview.replaceChildren(filename, contents);
    }, { signal });
  }
  root.append(prompt, menu, preview);
}
