import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const COLORS = ["bg-primary", "bg-primary-glow", "bg-success", "bg-warning", "bg-accent"];
const PIECES = Array.from({ length: 34 }, (_, index) => {
  const angle = (index / 34) * Math.PI * 2;
  const distance = 105 + (index % 5) * 22;
  return {
    left: 50 + Math.cos(angle) * 7,
    top: 43 + Math.sin(angle) * 5,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance + 70,
    rotation: 240 + (index % 6) * 90,
    delay: (index % 7) * 0.025,
    color: COLORS[index % COLORS.length],
    round: index % 3 === 0,
  };
});

/** A lightweight, deterministic celebration that respects reduced-motion settings. */
const ConfettiBurst = ({ active }: { active: boolean }) => {
  if (!active) return null;

  return (
    <div className="confetti-burst" aria-hidden="true">
      <div className="confetti-flash" />
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className={cn("confetti-piece", piece.color, piece.round && "rounded-full")}
          style={{
            "--confetti-left": `${piece.left}%`,
            "--confetti-top": `${piece.top}%`,
            "--confetti-x": `${piece.x}px`,
            "--confetti-y": `${piece.y}px`,
            "--confetti-r": `${piece.rotation}deg`,
            "--confetti-delay": `${piece.delay}s`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
};

export default ConfettiBurst;
