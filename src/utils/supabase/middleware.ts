import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  // Clean incoming request headers to prevent client-side header spoofing
  const requestHeaders = new Headers(request.headers)
  requestHeaders.delete('x-user-id')
  requestHeaders.delete('x-user-email')
  requestHeaders.delete('x-user-created-at')
  requestHeaders.delete('x-user-last-login')
  requestHeaders.delete('x-user-avatar-url')
  requestHeaders.delete('x-user-picture')

  let supabaseResponse = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  const supabase = createServerClient(
    url,
    key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Do not delete this!
  // This will refresh session if expired - required for Server Components
  // https://supabase.com/docs/guides/auth/server-side/nextjs
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protect routes centrally
  if (
    !user &&
    request.nextUrl.pathname.startsWith('/dashboard')
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from login
  if (
    user &&
    request.nextUrl.pathname === '/login'
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  // Inject authenticated user details into request headers for Server Components
  if (user) {
    requestHeaders.set('x-user-id', user.id)
    requestHeaders.set('x-user-email', user.email || '')
    requestHeaders.set('x-user-created-at', user.created_at || '')
    requestHeaders.set('x-user-last-login', user.last_sign_in_at || '')
    requestHeaders.set('x-user-avatar-url', user.user_metadata?.avatar_url || '')
    requestHeaders.set('x-user-picture', user.user_metadata?.picture || '')

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    })

    // Sync Supabase cookies to the final response
    supabaseResponse.cookies.getAll().forEach((c) => {
      response.cookies.set(c.name, c.value, {
        domain: c.domain,
        expires: c.expires,
        httpOnly: c.httpOnly,
        maxAge: c.maxAge,
        path: c.path,
        sameSite: c.sameSite,
        secure: c.secure,
      })
    })

    return response
  }

  return supabaseResponse
}
