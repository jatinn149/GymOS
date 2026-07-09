import { getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import EditWorkoutClient from './EditWorkoutClient'

export default async function EditWorkoutPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  return <EditWorkoutClient userId={user.id} />
}
