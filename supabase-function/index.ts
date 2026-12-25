import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const rank: Record<string, number> = {
  member: 0, moderator: 1, admin: 2, deputy_ceo: 3, ceo: 4, owner: 5,
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set on the server.' }, 500);
  }

  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: 'Authorization required. Please sign in again.' }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return json({ error: 'Session is invalid. Please sign in again.' }, 401);

  let body: { action?: string; target_user_id?: string | null };
  try { body = await req.json(); } catch { return json({ error: 'Invalid JSON request.' }, 400); }
  const action = String(body.action || '');
  const callerId = authData.user.id;
  const targetId = String(body.target_user_id || callerId);
  if (!['delete_user', 'reset_password'].includes(action)) return json({ error: 'Unknown operation.' }, 400);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetId)) {
    return json({ error: 'Invalid account identifier.' }, 400);
  }

  const [{ data: caller, error: callerError }, { data: target, error: targetError }] = await Promise.all([
    admin.from('profiles').select('id,role,username').eq('id', callerId).maybeSingle(),
    admin.from('profiles').select('id,role,username').eq('id', targetId).maybeSingle(),
  ]);
  if (callerError || !caller) return json({ error: 'Could not verify administrator permissions.' }, 403);
  if (targetError || !target) return json({ error: 'User profile not found.' }, 404);

  const callerRank = rank[caller.role] ?? 0;
  const targetRank = rank[target.role] ?? 0;
  const isSelf = callerId === targetId;

  if (action === 'delete_user') {
    if (target.role === 'owner') return json({ error: 'The owner account is protected from deletion.' }, 403);
    if (!isSelf && (callerRank < 3 || targetRank >= callerRank)) {
      return json({ error: 'Not enough permissions to delete this account.' }, 403);
    }
    if (isSelf && callerRank >= 5) return json({ error: 'The owner account is protected from deletion.' }, 403);
    const { error } = await admin.auth.admin.deleteUser(targetId);
    if (error) return json({ error: `Could not delete account: ${error.message}` }, 400);
    return json({ ok: true, deleted_user_id: targetId });
  }

  // Reset link generation is restricted to staff and strictly lower-ranked targets.
  if (callerRank < 3 || isSelf || targetRank >= callerRank) {
    return json({ error: 'Not enough permissions to reset this user’s password.' }, 403);
  }
  const { data: targetAuth, error: targetAuthError } = await admin.auth.admin.getUserById(targetId);
  const targetEmail = targetAuth.user?.email;
  if (targetAuthError || !targetEmail) return json({ error: 'No email address found for this account.' }, 400);
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email: targetEmail,
  });
  if (linkError || !linkData?.properties?.action_link) {
    return json({ error: `Could not create recovery link: ${linkError?.message || 'no link returned'}` }, 400);
  }
  return json({ ok: true, action_link: linkData.properties.action_link });
});
