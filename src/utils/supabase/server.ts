import { createServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'

export const createClient = async () => {
  const cookieStore = await cookies()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  return createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    }
  )
}

export const getAuthenticatedUser = async () => {
  try {
    const headersList = await headers()
    const headerUserId = headersList.get('x-user-id')
    const headerUserEmail = headersList.get('x-user-email')
    const headerCreatedAt = headersList.get('x-user-created-at')
    const headerLastLogin = headersList.get('x-user-last-login')
    const headerAvatarUrl = headersList.get('x-user-avatar-url')
    const headerPicture = headersList.get('x-user-picture')

    if (headerUserId) {
      return {
        id: headerUserId,
        email: headerUserEmail || undefined,
        created_at: headerCreatedAt || undefined,
        last_sign_in_at: headerLastLogin || undefined,
        user_metadata: {
          avatar_url: headerAvatarUrl || undefined,
          picture: headerPicture || undefined,
        }
      }
    }
  } catch (err) {
    console.warn('[getAuthenticatedUser] Failed to read headers, falling back to session:', err)
  }

  // Fallback to fetch from Supabase if headers are missing or fail
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user
  } catch (err) {
    console.warn('[getAuthenticatedUser] Supabase session fetch failed:', err)
    return null
  }
}
