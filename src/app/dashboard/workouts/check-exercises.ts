import { createAdminClient } from '@/utils/supabase/admin'

async function run() {
  const supabase = await createAdminClient()
  
  // Attempt to invoke the RPC with minimal dummy arguments
  const testPayload = {
    p_log_id: '11111111-1111-1111-1111-111111111111',
    p_user_id: '00000000-0000-0000-0000-000000000000', // invalid uuid but correct format
    p_workout_id: null,
    p_duration_seconds: 10,
    p_actual_rest_seconds: 5,
    p_recommended_rest_seconds: 5,
    p_sets: []
  }

  console.log('[Test RPC] Calling save_workout_session_atomic...')
  const { data, error } = await supabase.rpc('save_workout_session_atomic', testPayload)
  
  console.log('[Test RPC] Response data:', data)
  console.log('[Test RPC] Response error:', JSON.stringify(error, null, 2))
}

run()
