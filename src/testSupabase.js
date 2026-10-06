import { supabase } from './src/lib/supabase'

async function testConnection() {
  const { data, error } = await supabase
    .from('properties')
    .select('*')

  if (error) {
    console.error('Error:', error)
  } else {
    console.log('Connected to Supabase')
    console.log(data)
  }
}

testConnection()