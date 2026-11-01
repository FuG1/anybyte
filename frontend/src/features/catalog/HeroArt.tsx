import { useEffect, useRef } from "react";
import { Brand } from "../../shared/ui/Brand";

export function HeroArt() {
  const artRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = art.querySelector<HTMLElement>(".hero-animation");
    if (!animation) return;
    const handlePointerMove = (event: PointerEvent) => {
      const bounds = art.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      animation.style.setProperty(
        "--pointer-x",
        `${Math.max(-1, Math.min(1, x))}`,
      );
      animation.style.setProperty(
        "--pointer-y",
        `${Math.max(-1, Math.min(1, y))}`,
      );
    };
    const resetPointer = () => {
      animation.style.setProperty("--pointer-x", "0");
      animation.style.setProperty("--pointer-y", "0");
    };
    art.addEventListener("pointermove", handlePointerMove, { passive: true });
    art.addEventListener("pointerleave", resetPointer);
    return () => {
      art.removeEventListener("pointermove", handlePointerMove);
      art.removeEventListener("pointerleave", resetPointer);
    };
  }, []);
  return (
    <div className="hero-art" ref={artRef} aria-hidden="true">
      <div className="hero-animation">
        <div className="hero-animation-glow" />
        <div className="hero-animation-ring ring-one" />
        <div className="hero-animation-ring ring-two" />
        <div className="hero-animation-core">
          <Brand symbolOnly />
        </div>
        <span className="hero-animation-dot dot-one" />
        <span className="hero-animation-dot dot-two" />
        <span className="hero-animation-dot dot-three" />
      </div>
    </div>
  );
}
