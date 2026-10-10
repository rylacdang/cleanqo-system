export function scheduleAfterPaint(effect: () => void | (() => void)): () => void {
  let active = true;
  let cleanup: void | (() => void);
  let secondFrame: number | undefined;

  // Yield one painted frame to navigation before starting store updates or fetches.
  const firstFrame = requestAnimationFrame(() => {
    if (!active) return;

    secondFrame = requestAnimationFrame(() => {
      if (active) cleanup = effect();
    });
  });

  return () => {
    if (!active) return;

    active = false;
    cancelAnimationFrame(firstFrame);

    if (secondFrame !== undefined) cancelAnimationFrame(secondFrame);

    cleanup?.();
  };
}
