// It's a gatekeeper function that runs before ANY page loads. It intercepts every request and can:
// 1. Check if the user is logged in (by reading the auth cookie)
// 2. Redirect them to /login if they're not
// 3. Refresh the auth token (Supabase tokens expire, so you need to refresh them)

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server"

// This function runs BEFORE any page loads. Think of it like Django's middleware.
// "request" = the incoming HTTP request (like Django's HttpRequest object)
export async function middleware(request: NextRequest) {

    // Create a default "pass-through" response.
    // NextResponse.next() means "let the request continue to the page normally."
    // It's like Django middleware calling get_response(request) — "I'm not blocking this."
    // We use "let" (not "const") because we might need to REPLACE this response later
    // when Supabase refreshes the auth token and needs to set new cookies.
    let supabaseResponse = NextResponse.next({ request })

    // Create a Supabase client specifically for this middleware.
    // We can't use our lib/supabase/server.ts here because middleware
    // handles cookies differently than Server Components.
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,  // Your Supabase project URL
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,  // Your public API key
        {
            cookies: {
                // getAll(): "How do I READ cookies from the incoming request?"
                // Supabase calls this to find the user's auth token.
                // Like Django's request.COOKIES — reading what the browser sent us.
                getAll() {
                    return request.cookies.getAll()
                },

                // setAll(): "How do I WRITE cookies back to the browser?"
                // Supabase calls this when it refreshes an expired auth token.
                // It needs to send the new token back to the browser via cookies.
                setAll(cookiesToSet) {
                    // Step 1: Update the cookies on the REQUEST object.
                    // This ensures that if any code later reads the cookies,
                    // it gets the fresh values (not the old expired ones).
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    )

                    // Step 2: Create a NEW response with the updated request.
                    // We REPLACE supabaseResponse because the old one doesn't
                    // have the new cookies. This is why we used "let" above.
                    supabaseResponse = NextResponse.next({ request })

                    // Step 3: Set the cookies on the RESPONSE too.
                    // This is what actually sends the new cookies to the browser.
                    // "options" includes things like expiry date, httpOnly, etc.
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // Ask Supabase: "Who is this user?" by checking their auth cookie.
    // This also REFRESHES expired tokens (which triggers setAll above).
    // The { data: { user } } syntax is "destructuring" — it pulls out
    // the "user" field from inside the nested response object.
    // Python equivalent: user = (await supabase.auth.get_user())["data"]["user"]
    const {
        data: { user },
    } = await supabase.auth.getUser()

    // GATE: If there's no user AND they're trying to access /dashboard/*,
    // redirect them to /login. This protects all dashboard routes.
    // Like Django's @login_required decorator, but for entire route groups.
    if (!user && request.nextUrl.pathname.startsWith("/dashboard")) {
        const url = request.nextUrl.clone()  // Clone the current URL
        url.pathname = "/login"               // Change the path to /login
        return NextResponse.redirect(url)     // Send them to /login
    }

    // If they're logged in (or not accessing /dashboard), let them through
    return supabaseResponse
}

// This tells Next.js: "Only run this middleware for these URL patterns."
// Without this, it would run on EVERY request (images, CSS, API calls, etc.)
// :path* means "any sub-path" — so /dashboard/assets/123 is also protected.
export const config = {
    matcher: [
        "/dashboard/:path*",  // All dashboard pages (protected)
        "/login",              // Login page (to refresh tokens)
        "/signup",             // Signup page (to refresh tokens)
    ],
}