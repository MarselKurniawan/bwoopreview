import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

// Triggers handle immediate upgrades; this also reconciles older accounts on entry.
export const useVipLevelSync = () => {
  const { user, refreshProfile } = useAuth();
  const syncedUser = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      syncedUser.current = null;
      return;
    }
    if (syncedUser.current === user.id) return;
    syncedUser.current = user.id;

    const syncLevel = async () => {
      try {
        const { error } = await supabase.rpc("sync_my_vip_level");
        if (error) throw error;
        await refreshProfile();
      } catch (error) {
        syncedUser.current = null;
        console.error("Automatic VIP synchronization failed:", error);
      }
    };

    void syncLevel();
  }, [user, refreshProfile]);
};
