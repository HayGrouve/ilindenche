/**
 * Dropping a photo just outside a drop area makes the browser open the file
 * in place of the editor, losing unsaved work. This guard catches file drags
 * that no drop area handled and stops the browser's default.
 *
 * Drop areas (the gallery fields, Tina's image field and media manager, all
 * built on React handlers) call `preventDefault()` before the event bubbles
 * up to `window`, so they keep working: the guard only acts on events that
 * are still unhandled when they reach it.
 */

interface DragLikeEvent extends Event {
  dataTransfer?: { types?: ArrayLike<string> | Iterable<string>; dropEffect?: string } | null;
}

/** True when the drag carries files from the computer (not text or a list row). */
export function isFileDrag(event: DragLikeEvent): boolean {
  const types = event.dataTransfer?.types;
  return types ? Array.from(types).includes("Files") : false;
}

const guarded = new WeakSet<EventTarget>();

/** Installs the guard once per target (the admin's `window`). */
export function installStrayFileDropGuard(target: EventTarget): boolean {
  if (guarded.has(target)) return false;
  guarded.add(target);

  target.addEventListener("dragover", (event: DragLikeEvent) => {
    if (event.defaultPrevented || !isFileDrag(event)) return;
    event.preventDefault();
    // Shows the "no drop" cursor outside drop areas.
    if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
  });
  target.addEventListener("drop", (event: DragLikeEvent) => {
    if (event.defaultPrevented || !isFileDrag(event)) return;
    event.preventDefault();
  });
  return true;
}
