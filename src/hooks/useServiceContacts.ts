import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceContact } from "@/lib/serviceContacts";

export const SERVICE_CONTACTS_KEY = ["service-contacts"] as const;

export function useServiceContacts(enabled = true) {
  return useQuery({
    queryKey: SERVICE_CONTACTS_KEY,
    enabled,
    queryFn: async () => {
      const contacts: ServiceContact[] = [];
      for (let from = 0; ; ) {
        const { data, error } = await supabase.from("service_contacts")
          .select("id,label,phone").order("created_at").order("id").range(from, from + 99);
        if (error) throw error;
        if (!data?.length) return contacts;
        contacts.push(...data);
        from += data.length;
      }
    },
  });
}