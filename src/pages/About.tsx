import { Link } from "react-router-dom";
import { ArrowLeft } from "@/lib/icons";
import CompanyStory from "@/components/CompanyStory";

const About = () => (
  <main className="min-h-screen bg-background px-4 py-6 text-foreground">
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft className="h-4 w-4" /> Kembali ke beranda</Link>
      <h1 className="sr-only">Tentang BWOO</h1>
      <div className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-card"><CompanyStory /></div>
      <nav className="mt-6 flex flex-wrap justify-center gap-5 text-xs text-muted-foreground"><Link to="/contact">Layanan</Link><Link to="/privacy-policy">Privasi</Link><Link to="/terms-of-service">Ketentuan</Link></nav>
    </div>
  </main>
);

export default About;
