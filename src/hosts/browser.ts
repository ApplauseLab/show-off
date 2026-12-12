/// <reference lib="dom" />
import type { Core } from '../context';

/** Keep the return point across steps, route transitions and remeasurements. */
export function browserSession({ engine, targets }: Core) {
  const opener = document.activeElement;
  let lastTarget: HTMLElement | null = null;
  const remember = () => {
    const phase = engine.getSnapshot();
    if (phase.status !== 'shown') return;
    const id = phase.tour.steps[phase.index]?.target;
    const element = id && targets.node(id);
    if (element instanceof HTMLElement) lastTarget = element;
  };
  remember();
  const unsubscribe = engine.subscribe(remember);
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    engine.skip();
  };
  document.addEventListener('keydown', escape);
  document.addEventListener('scroll', engine.trackScroll, true);
  return () => {
    unsubscribe();
    document.removeEventListener('keydown', escape);
    document.removeEventListener('scroll', engine.trackScroll, true);
    queueMicrotask(() => {
      if (engine.getSnapshot().status !== 'idle') return;
      // The starting screen may have unmounted or moved into a hidden stack.
      if (
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener.getClientRects().length &&
        !opener.closest('[inert],[aria-hidden=true]')
      ) {
        opener.focus();
      } else {
        lastTarget?.focus({ preventScroll: true });
      }
    });
  };
}

const controls = 'button, a[href], input, select, textarea, [tabindex]';

/** Restrict focus to the tooltip and, for an interactive step, the actual target. */
export function browserStep(
  node: unknown,
  target: unknown,
  advance: (() => void) | undefined
) {
  if (!(node instanceof HTMLElement)) return;
  const control = target instanceof HTMLElement ? target : null;
  const hidden: HTMLElement[] = [];
  // Hide siblings along both paths without hiding the real press target.
  const layer = node.closest(
    '[data-testid="show-off-root"],[data-testid="show-off-host"]'
  );
  const isolate = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      if (child === node || child === control) continue;
      if (child.contains(node) || child.contains(control)) isolate(child);
      else if (child instanceof HTMLElement && !child.inert) {
        child.inert = true;
        hidden.push(child);
      }
    }
  };
  const tab = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    const items = [control, node]
      .flatMap((root) =>
        root
          ? [root, ...Array.from(root.querySelectorAll<HTMLElement>(controls))]
          : []
      )
      .filter(
        (item) =>
          item.tabIndex >= 0 &&
          !item.matches(':disabled,[aria-disabled=true]') &&
          item.getClientRects().length
      );
    event.preventDefault();
    const index = items.findIndex((item) => item === document.activeElement);
    const next =
      index < 0
        ? event.shiftKey
          ? items.length - 1
          : 0
        : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
    (items[next] ?? node).focus();
  };
  const click = () => {
    if (advance) setTimeout(advance, 0);
  };
  document.addEventListener('keydown', tab);
  control?.addEventListener('click', click, true);
  node.tabIndex = -1;
  node.focus({ preventScroll: true });
  if (layer) isolate(layer);
  return () => {
    document.removeEventListener('keydown', tab);
    control?.removeEventListener('click', click, true);
    hidden.forEach((element) => {
      element.inert = false;
    });
  };
}
