import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/database";

type AutoProfitResult = { claimed?: number; totalPaid?: number };

export const useAutoProfit = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const processedUser = useRef<string | null>(null);

  useEffect(() => {
    if (!user || !profile || processedUser.current === user.id) return;
    processedUser.current = user.id;

    const creditDueProfits = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("auto-claim-profits", { body: {} });
        if (error) throw error;
        const result = data as AutoProfitResult | null;
        const claimed = Number(result?.claimed ?? 0);
        const totalPaid = Number(result?.totalPaid ?? 0);
        if (claimed < 1) return;

        await refreshProfile();
        toast({
          title: "Profit otomatis masuk",
          description: `${formatCurrency(totalPaid)} dari ${claimed} produk sudah ditambahkan ke saldo.`,
        });
      } catch (error) {
        console.error("Automatic profit processing failed:", error);
      }
    };

    void creditDueProfits();
  }, [user, profile, refreshProfile, toast]);
};
