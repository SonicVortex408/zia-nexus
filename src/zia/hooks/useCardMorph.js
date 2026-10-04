"use client";
// GSAP owns the animation; state owns WHEN. One paused timeline per card, driven by play()/reverse():
// a reverse mid-flight continues from the current progress → interruptible, no jump (the "Overwrite Manager").
// Animates only transform / opacity / clip-path on an OVERLAY panel, so the card's bounding box never changes.
// Same animation runs for adaptive and manual opens → the two study arms differ only in the TRIGGER.
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { track } from "../lib/telemetry.js";

gsap.registerPlugin(useGSAP);

export function useCardMorph(cardRef, cardId, open) {
  const tl = useRef(null);

  useGSAP(
    () => {
      const card = cardRef.current;
      const panel = card?.querySelector('[data-morph="panel"]');
      if (!panel) return;
      const image = card.querySelector('[data-morph="image"]');
      const rows = card.querySelectorAll('[data-morph="row"]');
      const mm = gsap.matchMedia();
      mm.add(
        { calm: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          const d = ctx.conditions?.reduce ? 0 : 1; // reduced motion = instant
          tl.current = gsap
            .timeline({
              paused: true,
              defaults: { ease: "power2.inOut", overwrite: "auto" },
              onStart: () => track("morph", { cardId, phase: "start" }),
              onComplete: () => track("morph", { cardId, phase: "complete" }),
              onReverseComplete: () => track("morph", { cardId, phase: "reverse" }),
            })
            .fromTo(panel, { autoAlpha: 0, yPercent: 6, clipPath: "inset(100% 0% 0% 0%)" }, { autoAlpha: 1, yPercent: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.85 * d })
            .to(image, { scale: 1.04, duration: 0.85 * d }, 0)
            .from(rows, { autoAlpha: 0, y: 10, stagger: 0.09 * d, duration: 0.5 * d }, 0.3 * d);
        }
      );
    },
    { scope: cardRef }
  );

  useGSAP(
    () => {
      if (!tl.current) return;
      if (open) tl.current.timeScale(1).play();
      else tl.current.timeScale(1.25).reverse(); // retreat a little faster than entry, never abruptly
    },
    { dependencies: [open] }
  );
}
