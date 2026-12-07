// Gallery strip: touch swipes scroll it natively; previous/next buttons and
// mouse dragging make it usable with a mouse too. The counter shows which
// photo is in view.

export function setupGallery(gallery) {
  const track = gallery.querySelector('[data-gallery-track]');
  const items = [...track.children];
  const previous = gallery.querySelector('[data-gallery-prev]');
  const next = gallery.querySelector('[data-gallery-next]');
  const counter = gallery.querySelector('[data-gallery-count]');

  // How far each photo's left edge is from the track's snap position.
  const offsets = () => {
    const snapLeft =
      track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).scrollPaddingInlineStart);
    return items.map((item) => item.getBoundingClientRect().left - snapLeft);
  };

  // The photo nearest the snap position. Near the end of the strip the last
  // photo cannot reach it, so the end of the scroll range counts as the last.
  const currentIndex = () => {
    if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 1) return items.length - 1;
    const distances = offsets().map(Math.abs);
    return distances.indexOf(Math.min(...distances));
  };

  const goTo = (index) => {
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    track.scrollTo({ left: track.scrollLeft + offsets()[clamped], behavior: 'smooth' });
  };

  const update = () => {
    const index = currentIndex();
    counter.textContent = `${index + 1} / ${items.length}`;
    previous.disabled = index === 0;
    next.disabled = index === items.length - 1;
  };

  previous.addEventListener('click', () => goTo(currentIndex() - 1));
  next.addEventListener('click', () => goTo(currentIndex() + 1));
  track.addEventListener('scroll', update, { passive: true });
  update();

  // Mouse drag. Snapping is paused while dragging so the strip follows the
  // pointer, then the photo nearest the release point is snapped into place.
  let drag = null;
  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { x: event.clientX, scrollLeft: track.scrollLeft, moved: false };
    track.setPointerCapture(event.pointerId);
    track.dataset.dragging = 'true';
  });
  track.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 3) drag.moved = true;
    track.scrollLeft = drag.scrollLeft - dx;
  });
  const endDrag = (event) => {
    if (!drag) return;
    track.releasePointerCapture(event.pointerId);
    delete track.dataset.dragging;
    drag = null;
    goTo(currentIndex());
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  // Images are not dragged out as files while the strip is being dragged.
  track.addEventListener('dragstart', (event) => event.preventDefault());
}
