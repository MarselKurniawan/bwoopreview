import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Image } from "@/lib/icons";
export default function ArticlePhoto({ source, alt, className = "" }: { source: string | null; alt: string; className?: string }) {
  const privatePath = source?.startsWith("article-images/") ? source.slice(15) : null;
  const { data, isError } = useQuery({
    queryKey: ["article-photo", privatePath], enabled: !!privatePath, staleTime: 1800000,
    queryFn: async () => { const { data, error } = await supabase.storage.from("article-images").createSignedUrl(privatePath!, 3600); if (error) throw error; return data.signedUrl; },
  });
  const url = privatePath ? data : source;
  return url && !isError ? <img src={url} alt={alt} className={className} loading="lazy" /> : <div className={`flex items-center justify-center bg-secondary text-primary ${className}`}><Image className="h-10 w-10" aria-hidden="true" /><span className="sr-only">{isError ? "Foto belum dapat dimuat" : alt}</span></div>;
}
