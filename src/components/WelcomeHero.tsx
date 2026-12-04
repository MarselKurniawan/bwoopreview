import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "@/lib/icons";
import headquarters from "@/assets/terracycle-hq.jpeg";

export default function WelcomeHero({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <section className={`welcome-hero relative isolate overflow-hidden ${signedIn ? "min-h-[380px]" : "min-h-[480px] md:min-h-[560px]"}`}>
      <img src={headquarters} alt="Gedung TerraCycle dengan mural daur ulang" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
      <div className="welcome-photo-shade absolute inset-0 -z-10" />
      <div className={`mx-auto flex min-h-[inherit] max-w-6xl flex-col justify-end ${signedIn ? "px-5 py-8" : "px-6 py-12 md:px-10 md:py-16"}`}>
        <p className="mb-3 text-xs font-semibold uppercase tracking-normal text-primary-foreground/80">Daur ulang · Komunitas · Masa depan</p>
        <h1 className={`font-heading leading-tight tracking-normal text-primary-foreground ${signedIn ? "text-4xl" : "text-5xl md:text-6xl"}`}>TerraCycle</h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-primary-foreground/90">Memberi nilai baru pada material yang terbuang. Temukan program daur ulang dan tumbuh bersama komunitas mitra.</p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Button asChild className="h-12 rounded-lg normal-case tracking-normal"><Link to={signedIn ? "/product" : "/auth"}>{signedIn ? "Jelajahi perangkat" : "Bergabung sekarang"}<ArrowUpRight /></Link></Button>
          <Link to="/about" className="text-sm text-primary-foreground underline underline-offset-4">Kenali TerraCycle</Link>
        </div>
      </div>
    </section>
  );
}
