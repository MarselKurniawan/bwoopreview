import { useState } from "react";
import { ArrowUpRight, Calendar, ChevronRight, Newspaper } from "@/lib/icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export type HomeNewsItem = {
  id: string;
  title: string;
  summary: string;
  body: string;
  image_url: string | null;
  published_at: string;
};

const formatDate = (date: string) => new Date(date).toLocaleDateString("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const NewsCover = ({ item, className = "" }: { item: HomeNewsItem; className?: string }) => (
  <div className={`relative flex items-center justify-center overflow-hidden bg-secondary ${className}`}>
    {item.image_url ? (
      <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
    ) : (
      <>
        <span className="absolute -right-8 -top-10 h-28 w-28 rounded-full border-[18px] border-primary/10" aria-hidden="true" />
        <Newspaper className="h-10 w-10 text-primary/50" />
      </>
    )}
  </div>
);

const HomeNewsroom = ({ items }: { items: HomeNewsItem[] }) => {
  const [selected, setSelected] = useState<HomeNewsItem | null>(null);
  const [featured, ...otherItems] = items;

  return (
    <>
      <section aria-labelledby="home-newsroom-title" className="mt-7">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.16em] text-primary">
              <Newspaper className="h-3.5 w-3.5" /> BWOO NEWSROOM
            </p>
            <h2 id="home-newsroom-title" className="mt-1.5 text-xl leading-tight text-foreground">Berita & artikel pembaruan</h2>
          </div>
          <span className="mb-1 rounded-full bg-secondary px-2.5 py-1 text-[9px] font-semibold text-primary">
            {items.length} artikel
          </span>
        </div>

        {!featured ? (
          <div className="rounded-3xl border border-dashed border-primary/25 bg-card/70 px-6 py-10 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Newspaper className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-semibold text-foreground">Belum ada berita</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Kabar terbaru BWOO akan tampil di sini.</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSelected(featured)}
              className="group block w-full overflow-hidden rounded-3xl border border-border bg-card text-left shadow-card"
            >
              <NewsCover item={featured} className="aspect-[16/9]" />
              <div className="p-4">
                <div className="flex items-center gap-2 text-[9px] font-semibold text-primary">
                  <span className="rounded-full bg-secondary px-2 py-1">KABAR TERBARU</span>
                  <time dateTime={featured.published_at}>{formatDate(featured.published_at)}</time>
                </div>
                <h3 className="mt-3 text-[17px] leading-snug text-foreground">{featured.title}</h3>
                <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{featured.summary}</p>
                <span className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] font-bold text-primary">
                  Baca artikel
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:translate-x-0.5">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </span>
              </div>
            </button>

            {otherItems.length > 0 && (
              <div className="mt-3 space-y-2.5">
                {otherItems.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card/80 p-3 text-left shadow-card"
                  >
                    <NewsCover item={item} className="h-[76px] w-[76px] shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 text-[9px] text-primary">
                        <Calendar className="h-3 w-3" />
                        <time dateTime={item.published_at}>{formatDate(item.published_at)}</time>
                      </p>
                      <h3 className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-foreground">{item.title}</h3>
                      <p className="mt-1 line-clamp-1 text-[10px] text-muted-foreground">{item.summary}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
          {selected && (
            <ScrollArea className="h-[min(82dvh,720px)]">
              <article className="bg-card pb-8">
                <NewsCover item={selected} className="aspect-[16/9] rounded-none" />
                <div className="px-5 pt-5">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-primary">
                    <span className="rounded-full bg-secondary px-2.5 py-1">BWOO NEWSROOM</span>
                    <time dateTime={selected.published_at} className="text-muted-foreground">{formatDate(selected.published_at)}</time>
                  </div>
                  <DialogTitle className="mt-4 pr-5 text-2xl leading-tight text-foreground">{selected.title}</DialogTitle>
                  {selected.summary && (
                    <DialogDescription className="mt-4 border-l-2 border-primary pl-3 text-[12px] font-medium leading-relaxed text-foreground/80">
                      {selected.summary}
                    </DialogDescription>
                  )}
                  <div className="my-5 h-px bg-border" />
                  <p className="whitespace-pre-line text-[13px] leading-7 text-foreground/90">
                    {selected.body || selected.summary}
                  </p>
                  <footer className="mt-7 flex items-center gap-3 rounded-2xl bg-secondary p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      <Newspaper className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-foreground">Redaksi BWOO</p>
                      <p className="text-[9px] text-muted-foreground">Informasi dan pembaruan resmi untuk member.</p>
                    </div>
                  </footer>
                </div>
              </article>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default HomeNewsroom;
