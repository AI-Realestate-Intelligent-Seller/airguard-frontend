"use client";

import { useEffect } from "react";
import { cancelFrame, frame, useMotionValue, type FrameData, type MotionValue } from "motion/react";

/*
 * A scroll progress, softened. The browser scrolls in whole pixels and a mouse wheel in notches, so
 * anything that travels further than the page does shows those as small steps. This follows the
 * progress with a critically damped spring (no overshoot) and is still only while the scroll is.
 * A jump right past (a menu link, a reload part way down) is taken at once, not played.
 */
const JUMP = 0.35;

/** @param speed how tightly it follows: about 2 / speed seconds behind */
export function useSoftProgress(source: MotionValue<number>, speed = 14) {
  const soft = useMotionValue(source.get());
  useEffect(() => {
    let velocity = 0;
    let running = false;
    let last = source.get();
    soft.set(last);
    const step = ({ delta }: FrameData) => {
      const dt = Math.min(0.05, delta / 1000);
      const goal = source.get();
      const away = soft.get() - goal;
      const push = (velocity + speed * away) * dt;
      const decay = Math.exp(-speed * dt);
      velocity = (velocity - speed * push) * decay;
      const next = goal + (away + push) * decay;
      if (Math.abs(next - goal) < 0.0002 && Math.abs(velocity) < 0.002) {
        velocity = 0;
        running = false;
        cancelFrame(step);
        soft.set(goal);
      } else soft.set(next);
    };
    const off = source.on("change", (v) => {
      const jumped = Math.abs(v - last) > JUMP;
      last = v;
      if (jumped) {
        velocity = 0;
        soft.set(v);
      } else if (!running) {
        running = true;
        frame.update(step, true);
      }
    });
    return () => {
      off();
      cancelFrame(step);
    };
  }, [source, soft, speed]);
  return soft;
}
