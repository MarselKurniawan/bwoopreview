import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const LiveClock = ({ className = "" }: { className?: string }) => {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const date = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  return (
    <div className={`inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-[11px] ${className}`}>
      <Clock className="h-3.5 w-3.5" />
      <span className="font-heading tabular-nums">{time}</span>
      <span className="opacity-80">· {date}</span>
    </div>
  );
};
export default LiveClock;
