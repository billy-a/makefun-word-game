// Keyboard and mouse. Each key press or click calls its handler at once, inside the event, so
// the change is on screen the very next frame. Letters type, Enter welds, Backspace erases, Tab
// cuts, Escape pauses; the mouse clicks the same keys drawn on the board.
import { CUT_BUTTON, KEYS, SPEAKER, START_BUTTON, inside } from './layout.js';

/**
 * `toBoard(clientX, clientY)` turns a mouse position into board coordinates. `handlers` holds
 * letter(ch), erase(), weld(), enter(), cut(), confirm(id), pause(), mute() and hover(id | null).
 * Enter welds during play and starts or resumes on the other screens.
 */
export function attachInput(canvas, toBoard, handlers) {
  function onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      if (event.ctrlKey && (event.key === 'm' || event.key === 'M')) {
        event.preventDefault();
        handlers.mute();
      }
      return;
    }
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      handlers.letter(key.toLowerCase());
    } else if (key === 'Enter') {
      handlers.enter();
    } else if (key === ' ') {
      handlers.confirm();
    } else if (key === 'Backspace' || key === 'Delete') {
      handlers.erase();
    } else if (key === 'Tab') {
      handlers.cut();
    } else if (key === 'Escape') {
      handlers.pause();
    } else {
      return;
    }
    event.preventDefault();
  }

  /** The id of whatever clickable thing sits at a board point, or null. */
  function hit(x, y) {
    if (inside(SPEAKER, x, y)) return 'mute';
    if (inside(CUT_BUTTON, x, y)) return 'cut';
    for (const key of KEYS) if (inside(key, x, y)) return key.id;
    if (inside(START_BUTTON, x, y)) return 'start';
    return null;
  }

  function onPointerDown(event) {
    const point = toBoard(event.clientX, event.clientY);
    const id = hit(point.x, point.y);
    event.preventDefault();
    if (id === 'mute') handlers.mute();
    else if (id === 'cut') handlers.cut();
    else if (id === 'erase') handlers.erase();
    else if (id === 'weld') handlers.weld();
    else if (id !== null && id.length === 1) handlers.letter(id);
    // A click anywhere else starts or resumes, so the title and end screens need no aiming.
    if (id !== 'mute') handlers.confirm(id);
  }

  function onPointerMove(event) {
    const point = toBoard(event.clientX, event.clientY);
    handlers.hover(hit(point.x, point.y));
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', () => handlers.hover(null));
}
