import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import WorkoutsPageClient from './WorkoutsClient'

export default async function WorkoutsPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  return <WorkoutsPageClient userId={user.id} />
}
