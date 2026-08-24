import { createClient, type User } from 'npm:@supabase/supabase-js@2';

// Every Edge Function must call this before doing any real work -- it
// forwards the caller's own JWT and rejects unauthenticated requests, so
// nobody can burn Gemini free-tier quota anonymously.
export async function getAuthedUser(req: Request): Promise<User> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    throw new AuthError('Missing Authorization header');
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AuthError('Invalid or expired session');
  }

  return data.user;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
