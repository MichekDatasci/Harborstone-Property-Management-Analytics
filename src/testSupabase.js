import { supabase, supabaseConfigured } from './supabase.js';

async function testConnection() {
  if (!supabaseConfigured || !supabase) {
    console.warn(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
    );
    return;
  }

  const { data, error } = await supabase.from('properties').select('*').limit(5);

  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Connected to Supabase');
    console.log(data);
  }
}

testConnection();