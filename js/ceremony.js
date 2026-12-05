/* The moments worth marking: a full paper passed, a hall's gate opened.

   A score on a card is information; passing is an event, and it deserves a
   beat of its own before the details. The rune ring draws itself, sparks rise,
   the learner's own guide stands in the middle, and then it gets out of the
   way: one button, Escape, or a click anywhere. With reduced motion it is the
   same picture, still. */
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

export function celebrate({ kicker, title, line, accent = '--gold', guide = '', action = 'Videre' }) {
  const previous = document.activeElement;
  const overlay = document.createElement('div');
  overlay.className = 'ceremony';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'ceremonyTitle');
  overlay.style.setProperty('--accent', `var(${accent})`);

  const ring = [...RUNES].map((rune, index, all) => {
    const angle = (index / all.length) * Math.PI * 2 - Math.PI / 2;
    return `<text x="${(120 + Math.cos(angle) * 100).toFixed(1)}" y="${(120 + Math.sin(angle) * 100).toFixed(1)}" style="--i:${index}">${rune}</text>`;
  }).join('');
  const sparks = Array.from({ length: 28 }, (_, index) => {
    const angle = (index / 28) * 360 + (index % 3) * 7;
    const distance = 120 + (index * 37) % 110;
    return `<i style="--a:${angle}deg; --r:${distance}px; --t:${(index % 7) * 0.07}s"></i>`;
  }).join('');

  overlay.innerHTML = `
    <div class="ceremony-panel">
      <div class="ceremony-emblem" aria-hidden="true">
        <div class="ceremony-sparks">${sparks}</div>
        <svg viewBox="0 0 240 240">
          <circle class="ceremony-ring" cx="120" cy="120" r="112"/>
          <circle class="ceremony-ring inner" cx="120" cy="120" r="86"/>
          <g class="ceremony-runes">${ring}</g>
        </svg>
        <span class="ceremony-guide">${guide}</span>
      </div>
      <p class="ceremony-kicker">${kicker}</p>
      <h2 class="ceremony-title" id="ceremonyTitle">${title}</h2>
      <p class="ceremony-line">${line}</p>
      <button class="btn primary ceremony-go" type="button">${action}</button>
    </div>`;

  const close = () => {
    overlay.classList.add('leaving');
    removeEventListener('keydown', onKey, true);
    setTimeout(() => overlay.remove(), 260);
    previous?.focus?.({ preventScroll: true });
  };
  const onKey = (event) => {
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target.closest('.ceremony-go')) close();
  });
  addEventListener('keydown', onKey, true);
  document.body.append(overlay);
  requestAnimationFrame(() => overlay.querySelector('.ceremony-go').focus({ preventScroll: true }));
}
