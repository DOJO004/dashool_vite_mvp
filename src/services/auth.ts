import type { Session } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  getSupabaseSetupError,
  hasSupabaseConfig,
} from '../lib/supabase';

export type AuthUser = {
  id: string;
  email?: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  user: AuthUser;
};

function toAuthSession(session: Session | null): AuthSession | null {
  if (!session || !session.user || !session.access_token || !session.expires_at) {
    return null;
  }

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at,
    user: {
      id: session.user.id,
      email: session.user.email,
    },
  };
}

function getRedirectUrl(): string {
  return window.location.origin + window.location.pathname;
}

export { getSupabaseSetupError };

export async function sendMagicLink(email: string): Promise<void> {
  if (!hasSupabaseConfig()) {
    throw new Error(getSupabaseSetupError() || 'Supabase config missing.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: getRedirectUrl(),
      shouldCreateUser: true,
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function signInWithGoogle(): Promise<void> {
  if (!hasSupabaseConfig()) {
    throw new Error(getSupabaseSetupError() || 'Supabase config missing.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getRedirectUrl(),
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(error.message);
  }

  return toAuthSession(data.session);
}

export async function handleAuthRedirect(): Promise<AuthSession | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(error.message);
  }

  return toAuthSession(data.session);
}

export async function logout(_session: AuthSession): Promise<void> {
  if (!hasSupabaseConfig()) return;

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}
