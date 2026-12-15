"use client";

import * as React from "react";

/** Finger travel (px) before a touch counts as a swipe and picks a direction. */
const SLOP = 8;
/** Only this last stretch (ms) of the swipe decides how fast it was. */
const VELOCITY_WINDOW = 100;
const SETTLE = "200ms cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Should letting go here close the viewer? A long enough pull does it, and so
 * does a short quick flick. Changing your mind and moving back up never does.
 * `velocity` is in px/ms, positive downwards.
 */
export function shouldDismissSwipe(
  distance: number,
  velocity: number,
  stageHeight: number
): boolean {
  if (velocity < -0.1) return false;
  if (distance >= Math.min(120, stageHeight * 0.15)) return true;
  return distance >= 24 && velocity >= 0.35;
}

export interface SwipeSample {
  y: number;
  time: number;
}

/**
 * Speed (px/ms, positive downwards) over the last `VELOCITY_WINDOW` ms before
 * letting go. Counts from where the finger was when that window opened, so a
 * rest before letting go reads as slow and sparse samples don't get lost.
 */
export function releaseVelocity(
  samples: readonly SwipeSample[],
  release: SwipeSample
): number {
  const opened = release.time - VELOCITY_WINDOW;
  const start =
    samples.filter((sample) => sample.time <= opened).at(-1) ?? samples[0];
  if (!start) return 0;
  const elapsed = Math.min(release.time - start.time, VELOCITY_WINDOW);
  return elapsed > 0 ? (release.y - start.y) / elapsed : 0;
}

/** True while the visitor has pinch-zoomed the page. */
function usePinchZoomed(): boolean {
  return React.useSyncExternalStore(
    (onChange) => {
      window.visualViewport?.addEventListener("resize", onChange);
      return () =>
        window.visualViewport?.removeEventListener("resize", onChange);
    },
    () => (window.visualViewport?.scale ?? 1) > 1.01,
    () => false
  );
}

interface Swipe {
  pointerId: number;
  startX: number;
  startY: number;
  /** Set once the finger has clearly moved down; the photo follows from here. */
  originY: number | null;
  samples: SwipeSample[];
}

/**
 * Swipe down to close, for touch and pen. The target follows the finger while
 * the backdrop fades; letting go either closes or springs back.
 *
 * The target must leave vertical panning to us (`touch-action: pan-x`), except
 * while pinch-zoomed, when one finger has to move around the photo:
 * `isZoomed` says which applies.
 */
export function useSwipeDownToClose({
  targetRef,
  backdropRef,
  onClose,
}: {
  targetRef: React.RefObject<HTMLElement | null>;
  backdropRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const [isSwiping, setIsSwiping] = React.useState(false);
  const isZoomed = usePinchZoomed();
  const swipeRef = React.useRef<Swipe | null>(null);

  const place = (distance: number, opacity: number, animate: boolean) => {
    const target = targetRef.current;
    const backdrop = backdropRef.current;
    if (target) {
      const scale = 1 - 0.1 * Math.min(distance / target.clientHeight, 1);
      target.style.transition = animate ? `transform ${SETTLE}` : "none";
      target.style.transform = distance
        ? `translateY(${distance}px) scale(${scale})`
        : "";
    }
    if (backdrop) {
      backdrop.style.transition = animate ? `opacity ${SETTLE}` : "none";
      backdrop.style.opacity = String(opacity);
    }
  };

  const springBack = () => {
    const wasSwiping = swipeRef.current?.originY != null;
    swipeRef.current = null;
    if (!wasSwiping) return;
    place(0, 1, true);
    setIsSwiping(false);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    // A second finger means pinching, not swiping.
    if (!event.isPrimary) return springBack();
    if (event.pointerType === "mouse" || isZoomed) return;
    swipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originY: null,
      samples: [{ y: event.clientY, time: event.timeStamp }],
    };
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const swipe = swipeRef.current;
    const target = targetRef.current;
    if (!swipe || !target || swipe.pointerId !== event.pointerId) return;

    if (swipe.originY === null) {
      const dx = event.clientX - swipe.startX;
      const dy = event.clientY - swipe.startY;
      if (Math.hypot(dx, dy) < SLOP) return;
      if (dy <= Math.abs(dx)) {
        // Sideways belongs to the photo track, up does nothing.
        swipeRef.current = null;
        return;
      }
      swipe.originY = swipe.startY + SLOP;
      setIsSwiping(true);
    }

    swipe.samples.push({ y: event.clientY, time: event.timeStamp });

    const distance = Math.max(0, event.clientY - swipe.originY);
    const progress = Math.min(distance / (target.clientHeight / 2), 1);
    place(distance, 1 - 0.6 * progress, false);
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const swipe = swipeRef.current;
    const target = targetRef.current;
    if (!swipe || !target || swipe.pointerId !== event.pointerId) return;
    if (swipe.originY === null) {
      swipeRef.current = null;
      return;
    }

    const distance = Math.max(0, event.clientY - swipe.originY);
    const velocity = releaseVelocity(swipe.samples, {
      y: event.clientY,
      time: event.timeStamp,
    });

    if (!shouldDismissSwipe(distance, velocity, target.clientHeight)) {
      return springBack();
    }
    swipeRef.current = null;
    // Keep going the way the finger went while the dialog fades out. The
    // backdrop fades from wherever the swipe left it.
    target.style.transition = `transform ${SETTLE}`;
    target.style.transform = `translateY(${distance + target.clientHeight * 0.25}px) scale(0.9)`;
    onClose();
  };

  return {
    isSwiping,
    isZoomed,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: springBack,
    },
  };
}
