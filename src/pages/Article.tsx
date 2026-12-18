import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Newspaper } from "@/lib/icons";
import ArticlePhoto from "@/components/ArticlePhoto";
export default function Article() {
  const { id } = useParams();
  const valid = /^[0-9a-f-]{36}$/i.test(id || "");
  const { data: article, isLoading, isError, refetch } = useQuery({ queryKey: ["articles", id], enabled: valid, queryFn: async () => {
    const { data, error } = await supabase.from("news_articles").select("*").eq("id", id!).eq("is_active", true).maybeSingle(); if (error) throw error; return data;
  }});
  return <main className="min-h-dvh bg-background pb-16">
    <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur"><div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4"><Link to="/home" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" />Kembali ke Beranda</Link><span className="text-xs font-bold tracking-widest text-primary">BWOO NEWSROOM</span></div></header>
    {isLoading ? <p className="p-12 text-center text-muted-foreground">Memuat artikel…</p> : isError ? <div className="p-12 text-center"><p>Artikel belum dapat dimuat.</p><button className="mt-3 text-primary" onClick={() => void refetch()}>Coba lagi</button></div> : !article ? <h1 className="p-12 text-center text-xl">Artikel tidak ditemukan</h1> : <article className="mx-auto max-w-4xl">
      <div className="px-5 pb-7 pt-10 sm:px-10"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Berita & pembaruan</p><h1 className="mt-4 text-3xl leading-tight text-foreground sm:text-5xl">{article.title}</h1><p className="mt-5 text-xs text-muted-foreground">Redaksi BWOO · {new Date(article.published_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p></div>
      {article.image_url && <figure className="sm:px-10"><ArticlePhoto source={article.image_url} alt={article.title} className="aspect-[16/9] w-full object-cover sm:rounded-3xl" /></figure>}
      <div className="px-5 pt-8 sm:px-10"><p className="border-l-4 border-primary pl-5 text-lg leading-relaxed text-foreground/80">{article.summary}</p><div className="mt-8 space-y-6 text-[15px] leading-8 text-foreground/90">{article.body.split(/\n\s*\n/).map((text, i) => <p key={i} className="whitespace-pre-line">{text}</p>)}</div><footer className="mt-12 flex items-center gap-3 border-t border-border pt-6 text-primary"><Newspaper className="h-7 w-7" /><span className="text-sm font-bold">BWOO · Berita & artikel pembaruan</span></footer></div>
    </article>}
  </main>;
}
