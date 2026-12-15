import { describe, expect, it } from "vitest";
import {
  releaseVelocity,
  shouldDismissSwipe,
} from "@/components/editorial/swipe-down";

const PHONE = 844;
const PHONE_SIDEWAYS = 390;

describe("shouldDismissSwipe", () => {
  it("closes after a long slow pull", () => {
    expect(shouldDismissSwipe(130, 0, PHONE)).toBe(true);
  });

  it("closes after a short quick flick", () => {
    expect(shouldDismissSwipe(50, 0.4, PHONE)).toBe(true);
  });

  it("stays open after a short slow pull", () => {
    expect(shouldDismissSwipe(60, 0.1, PHONE)).toBe(false);
  });

  it("stays open after a twitch, however quick", () => {
    expect(shouldDismissSwipe(10, 2, PHONE)).toBe(false);
  });

  it("stays open when the finger is heading back up", () => {
    expect(shouldDismissSwipe(200, -0.5, PHONE)).toBe(false);
  });

  it("asks for a shorter pull on a phone held sideways", () => {
    expect(shouldDismissSwipe(70, 0, PHONE_SIDEWAYS)).toBe(true);
  });
});

describe("releaseVelocity", () => {
  it("counts the whole flick when samples are sparse", () => {
    // Recorded from a real touch: 60px in about a tenth of a second.
    const samples = [
      { y: 350, time: 0 },
      { y: 370, time: 2 },
      { y: 390, time: 37 },
      { y: 410, time: 70 },
    ];
    expect(releaseVelocity(samples, { y: 410, time: 103 })).toBeCloseTo(0.4);
  });

  it("is zero when the finger rests before letting go", () => {
    const samples = [
      { y: 350, time: 0 },
      { y: 450, time: 80 },
    ];
    expect(releaseVelocity(samples, { y: 450, time: 400 })).toBe(0);
  });

  it("is not slowed down by a rest before the flick", () => {
    const samples = [
      { y: 360, time: 0 },
      { y: 400, time: 1050 },
    ];
    expect(releaseVelocity(samples, { y: 410, time: 1080 })).toBeCloseTo(0.5);
  });

  it("is negative when the finger goes back up", () => {
    const samples = [
      { y: 500, time: 0 },
      { y: 460, time: 50 },
    ];
    expect(releaseVelocity(samples, { y: 440, time: 80 })).toBeLessThan(-0.1);
  });
});
