/**
 * Lets a reader pick an agent in the guide's drawing: its strands light up and
 * its sentence stays. Without this script every sentence is on the page.
 */
export function startWeb(svg: SVGElement): void {
  const page = svg.closest('article');
  if (page === null) return;
  const says = [...page.querySelectorAll<HTMLElement>('.says li')];
  const knots = [...svg.querySelectorAll('.knot')];
  const strands = [...svg.querySelectorAll<SVGPathElement>('.strand')].map((strand) => ({
    strand,
    ends: (strand.dataset['ends'] ?? '').split(' ').map(Number),
  }));
  const buttons = [...page.querySelectorAll('.names li')].map((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...item.childNodes);
    item.append(button);
    return button;
  });
  const pick = (picked: number) => {
    const near = new Set([picked]);
    strands.forEach(({ strand, ends }) => {
      const lit = ends.includes(picked);
      strand.classList.toggle('lit', lit);
      if (lit) ends.forEach((end) => near.add(end));
    });
    knots.forEach((knot, index) => knot.classList.toggle('dim', !near.has(index)));
    buttons.forEach((button, index) =>
      button.setAttribute('aria-pressed', String(index === picked)),
    );
    says.forEach((sentence, index) => {
      sentence.hidden = index !== picked;
    });
  };
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => pick(index));
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') pick(index);
    });
  });
  pick(0);
  page.querySelector('.says')?.setAttribute('aria-live', 'polite');
}
