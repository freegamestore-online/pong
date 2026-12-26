import { GameShell } from "@freegamestore/games";
import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Game } from "../components/Game";

function setup() {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 600, 400));
  const fillRect = vi.fn<CanvasRenderingContext2D["fillRect"]>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect, setTransform: vi.fn(), setLineDash: vi.fn(), beginPath: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), arc: vi.fn(), fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D);

  render(<Game onScore={vi.fn()} onGameOver={vi.fn()} />, { wrapper: GameShell });
  const canvas = document.querySelector("canvas")!;

  // Read the player paddle drawn on the next frame, before it reaches the finger.
  function paddleTop() {
    fillRect.mockClear();
    vi.advanceTimersToNextFrame();
    return fillRect.mock.calls.find(([x]) => x === 20)![1];
  }
  return { canvas, paddleTop };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("paddle touch control", () => {
  it.each(["touchEnd", "touchCancel"] as const)("keeps following a stationary finger after %s", (release) => {
    const { canvas, paddleTop } = setup();
    const held = { clientX: 100, clientY: 50 };
    const other = { clientX: 150, clientY: 350 };
    const initial = paddleTop();
    fireEvent.touchStart(canvas, { touches: [held], targetTouches: [held] });
    fireEvent.touchStart(canvas, { touches: [held, other], targetTouches: [held, other] });
    const before = paddleTop();
    expect(before).toBeGreaterThan(initial);

    fireEvent[release](canvas, { touches: [held], targetTouches: [held], changedTouches: [other] });
    const after = paddleTop();
    expect(after).toBeLessThan(before);

    fireEvent[release](canvas, { touches: [], targetTouches: [], changedTouches: [held] });
    expect(paddleTop()).toBe(after);
  });

  it("ignores remaining touches on the right or from a previous canvas", () => {
    const { canvas, paddleTop } = setup();
    const old = { clientX: 80, clientY: 350 };
    const right = { clientX: 450, clientY: 350 };
    const left = { clientX: 100, clientY: 50 };
    fireEvent.touchStart(canvas, { touches: [old, right, left], targetTouches: [right, left] });
    const before = paddleTop();
    fireEvent.touchEnd(canvas, { touches: [old, right], targetTouches: [right], changedTouches: [left] });
    expect(paddleTop()).toBe(before);
  });
});
