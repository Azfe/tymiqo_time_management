import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database'

const PRIVATE_ROUTES = [
  '/dashboard',
  '/history',
  '/stats',
  '/categories',
  '/settings',
]
const PUBLIC_ONLY_ROUTES = ['/', '/login', '/signup']

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          )
        },
      },
    },
  )

  // Do not put code between createServerClient and getClaims(): this call refreshes the token.
  const { data } = await supabase.auth.getClaims()
  const isLoggedIn = Boolean(data?.claims)

  const { pathname } = request.nextUrl
  const isPrivate = PRIVATE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )

  if (!isLoggedIn && isPrivate) return redirectTo(request, response, '/login')
  if (isLoggedIn && PUBLIC_ONLY_ROUTES.includes(pathname)) {
    return redirectTo(request, response, '/dashboard')
  }

  return response
}

function redirectTo(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  const redirect = NextResponse.redirect(url)
  // Copy the refreshed cookies so the session is not lost on redirect
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}
