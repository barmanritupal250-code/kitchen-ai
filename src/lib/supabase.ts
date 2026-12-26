import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY') &&
    supabaseUrl.startsWith('http'),
);

export const isGoogleAuthEnabled =
  isSupabaseConfigured && (import.meta.env.VITE_ENABLE_GOOGLE_AUTH as string | undefined) === 'true';

export const isFacebookAuthEnabled =
  isSupabaseConfigured && (import.meta.env.VITE_ENABLE_FACEBOOK_AUTH as string | undefined) === 'true';

export const isPhoneAuthEnabled =
  isSupabaseConfigured && (import.meta.env.VITE_ENABLE_PHONE_AUTH as string | undefined) === 'true';

/** Deep-link redirect URL that works on both Web and Capacitor Android APK */
export function getOAuthRedirectUrl(): string {
  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  return isCapacitorNative ? 'com.kitchenai.app://auth/callback' : window.location.origin;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
