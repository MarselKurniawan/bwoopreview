import { useEffect } from "react";
import confetti from "canvas-confetti";

const COLOR_TOKENS = ["--primary", "--primary-glow", "--success", "--warning", "--highlight"];

const themeColors = () => {
  const styles = window.getComputedStyle(document.documentElement);
  return COLOR_TOKENS
    .map((token) => styles.getPropertyValue(token).trim())
    .filter(Boolean)
    .map((value) => `hsl(${value})`);
};

/** Full-screen confetti with gravity, flutter, and two side cannons. */
const ConfettiBurst = ({ active }: { active: boolean }) => {
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const colors = themeColors();
    const shared = {
      colors,
      zIndex: 200,
      disableForReducedMotion: true,
      useWorker: false,
    };
    const timers: number[] = [];
    let animationFrame = 0;
    let stopped = false;

    confetti({
      ...shared,
      particleCount: 130,
      spread: 105,
      startVelocity: 52,
      origin: { x: 0.5, y: 0.58 },
      gravity: 0.9,
      scalar: 1.05,
      ticks: 280,
      shapes: ["square", "circle"],
    });

    timers.push(window.setTimeout(() => {
      confetti({
        ...shared,
        particleCount: 75,
        spread: 120,
        startVelocity: 38,
        origin: { x: 0.5, y: 0.45 },
        gravity: 1.05,
        scalar: 0.8,
        ticks: 240,
      });
    }, 220));

    const sideCannonsUntil = Date.now() + 1100;
    const fireSideCannons = () => {
      if (stopped) return;
      confetti({
        ...shared,
        particleCount: 4,
        angle: 60,
        spread: 58,
        startVelocity: 48,
        origin: { x: 0, y: 0.72 },
        drift: 0.6,
        ticks: 240,
      });
      confetti({
        ...shared,
        particleCount: 4,
        angle: 120,
        spread: 58,
        startVelocity: 48,
        origin: { x: 1, y: 0.72 },
        drift: -0.6,
        ticks: 240,
      });
      if (Date.now() < sideCannonsUntil) animationFrame = window.requestAnimationFrame(fireSideCannons);
    };
    animationFrame = window.requestAnimationFrame(fireSideCannons);

    return () => {
      stopped = true;
      timers.forEach(window.clearTimeout);
      window.cancelAnimationFrame(animationFrame);
      confetti.reset();
    };
  }, [active]);

  if (!active) return null;
  return <div className="confetti-burst" aria-hidden="true"><div className="confetti-flash" /></div>;
};

export default ConfettiBurst;
