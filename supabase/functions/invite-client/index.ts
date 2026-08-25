// Resolves an email to a user id and creates a pending coach_client_links
// row. The email lookup is the one piece of this app that genuinely needs
// the service-role key (auth.users isn't queryable via PostgREST/RLS) --
// SUPABASE_SERVICE_ROLE_KEY is auto-injected into every Edge Function's
// environment, no new secret needed. The link insert itself uses the
// caller's own forwarded JWT, not service-role, since the plain
// `coach_id = auth.uid()` RLS policy is all that's needed once the
// client's id is known.

import { createClient } from 'npm:@supabase/supabase-js@2';
import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

type InviteRequest = { client_email: string };

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    const coach = await getAuthedUser(req);
    const authHeader = req.headers.get('Authorization')!;

    const body = (await req.json()) as InviteRequest;
    const clientEmail = body.client_email?.trim().toLowerCase();
    if (!clientEmail) {
      return new Response(JSON.stringify({ ok: false, error: 'client_email is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const callerClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: coachProfile, error: profileError } = await callerClient
      .from('profiles')
      .select('role')
      .eq('id', coach.id)
      .single();
    if (profileError) throw profileError;
    if (coachProfile.role !== 'coach') {
      return new Response(JSON.stringify({ ok: false, error: 'Only coaches can send invites' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    // Small personal-scale app -- a full list-and-filter is fine, no need
    // for a paginated search API. Deliberately returns a clear "no
    // account found" rather than a generic anti-enumeration response: a
    // coach here personally knows their clients, this isn't a public
    // product where email enumeration is a real risk.
    const { data: usersPage, error: usersError } = await serviceClient.auth.admin.listUsers({
      perPage: 1000,
    });
    if (usersError) throw usersError;
    const clientUser = usersPage.users.find((user) => user.email?.toLowerCase() === clientEmail);
    if (!clientUser) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: `No account found for ${clientEmail}. They need to sign up first.`,
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
    if (clientUser.id === coach.id) {
      return new Response(JSON.stringify({ ok: false, error: "You can't invite yourself." }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: link, error: insertError } = await callerClient
      .from('coach_client_links')
      .insert({
        coach_id: coach.id,
        client_id: clientUser.id,
        client_email: clientEmail,
        status: 'pending',
      })
      .select()
      .single();
    if (insertError) throw insertError;

    return new Response(JSON.stringify({ ok: true, link }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    console.error('[invite-client] unexpected error', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
