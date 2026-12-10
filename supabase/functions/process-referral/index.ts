import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

// Compatibility endpoint: never pay from a caller-supplied amount.
// Daily rebates are credited within claim_investment_atomic; purchase commissions are disabled.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') || '';
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: 'Unauthorized' }, 401);
    const parsed = z.object({ userId: z.string().uuid(), type: z.enum(['commission', 'rabat']) }).safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Invalid referral request' }, 400);
    if (parsed.data.userId !== data.user.id) return json({ error: 'Unauthorized' }, 401);
    return json({ success: true, skipped: true, reason: parsed.data.type === 'commission' ? 'purchase_commissions_disabled' : 'rebates_paid_with_atomic_claim', rewards: [], totalReward: 0 });
  } catch {
    return json({ error: 'Unable to process referral request' }, 400);
  }
});
