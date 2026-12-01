"use client";

import { useRef } from "react";
import type { PointerEvent, ReactNode } from "react";

const pressAttribute = "data-mobile-pressed";
const pressTarget = "a[href], button:enabled, summary, label:has(input[type='radio']:enabled), tr:has(button[aria-haspopup='dialog'])";
const scrollThreshold = 8;

interface ActivePress {
  readonly control: Element;
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
}

export function MobileTouchSurface({ children, className }: { readonly children: ReactNode; readonly className: string }) {
  const activePress = useRef<ActivePress | null>(null);

  function clearPress() {
    activePress.current?.control.removeAttribute(pressAttribute);
    activePress.current = null;
  }

  function startPress(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !(event.target instanceof Element)) return;
    clearPress();
    if (!event.isPrimary) return;
    const control = event.target.closest(pressTarget);
    if (!control || control.closest("[inert], [aria-disabled='true']")) return;

    activePress.current = { control, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    control.setAttribute(pressAttribute, "");
  }

  function movePress(event: PointerEvent<HTMLDivElement>) {
    const press = activePress.current;
    if (press?.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) >= scrollThreshold) clearPress();
  }

  function endPress(event: PointerEvent<HTMLDivElement>) {
    if (activePress.current?.pointerId === event.pointerId) clearPress();
  }

  return (
    <div
      className={className}
      data-mobile-experience
      onPointerDownCapture={startPress}
      onPointerMoveCapture={movePress}
      onPointerUpCapture={endPress}
      onPointerCancelCapture={endPress}
      onContextMenuCapture={clearPress}
    >
      {children}
    </div>
  );
}
