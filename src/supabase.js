import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('Supabase URL:', supabaseUrl)
console.log('Supabase Key:', supabaseKey)

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey)

// Function to fetch the logged-in tenant's details
export async function getTenantProfile() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) console.error('Error fetching tenant profile:', error);
  return data;
}

// Function to link/register a tenant manually if auto-trigger isn't used
export async function linkTenantAccount(fullName, inviteCode = null) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('tenants')
    .insert([
      {
        user_id: user.id,
        email: user.email,
        full_name: fullName,
        invite_code: inviteCode
      }
    ]);

  if (error) throw error;
  return data;
}