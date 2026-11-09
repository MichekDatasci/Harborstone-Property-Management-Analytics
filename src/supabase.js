import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export async function getTenantProfile() {
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) console.error('Error fetching tenant profile:', error);
  return data;
}

export async function linkTenantAccount(fullName, inviteCode = null) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) throw new Error('User not authenticated');

  const { data, error } = await supabase.from('tenants').insert([
    {
      user_id: user.id,
      email: user.email,
      full_name: fullName,
      invite_code: inviteCode,
    },
  ]);

  if (error) throw error;
  return data;
}