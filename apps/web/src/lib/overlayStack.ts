/**
 * Shared overlay manager for Modal and SlideOver:
 * - Reference-counted body scroll lock (safe with stacked modals)
 * - LIFO Escape stack (Escape only closes the topmost overlay)
 * - Focusable element helper for accessible focus trapping
 */
type OverlayEntry = {
  id: symbol;
  onEscape: () => void;
};

let scrollLockCount = 0;
let previousOverflow = '';
const escapeStack: OverlayEntry[] = [];
let keydownBound = false;

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  const top = escapeStack[escapeStack.length - 1];
  if (top) {
    e.stopPropagation();
    top.onEscape();
  }
}

export function acquireScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (scrollLockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      document.body.style.overflow = previousOverflow;
    }
  };
}

export function registerEscapeHandler(id: symbol, onEscape: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  escapeStack.push({ id, onEscape });
  if (!keydownBound) {
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    keydownBound = true;
  }

  return () => {
    const idx = escapeStack.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      escapeStack.splice(idx, 1);
    }
    if (escapeStack.length === 0 && keydownBound) {
      window.removeEventListener('keydown', handleGlobalKeyDown, true);
      keydownBound = false;
    }
  };
}

export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
  );
}

export function isTopOverlay(id: symbol): boolean {
  return escapeStack.length > 0 && escapeStack[escapeStack.length - 1].id === id;
}
