'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import Image from 'next/image'

export function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    let mounted = true

    const load = async () => {
      const { data } = await supabase.auth.getUser()
      if (!mounted) return
      setEmail(data.user?.email ?? null)
    }

    load()

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const logout = async () => {
    setLoggingOut(true)
    try {
      await supabase.auth.signOut()
      router.push('/')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header style={{
      background: 'rgba(255,255,255,0.92)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      borderBottom: '1px solid #e5e7eb',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <div style={{
        maxWidth: 920,
        margin: '0 auto',
        padding: '0 20px',
        height: 48,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        fontFamily: "'DM Sans','Segoe UI',sans-serif",
      }}>
        {/* Left: logo + nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <Image
              src="/procureAI_logo_transparent.png"
              alt="procureAI logo"
              width={50}
              height={10}
              priority
            />
          </Link>

          <div style={{ width: 1, height: 16, background: '#e5e7eb' }} />

          <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {([
              { href: '/deals',     label: 'Deals'    },
              { href: '/deals/new', label: 'New Deal' },
            ] as const).map(({ href, label }) => {
              const active = pathname === href
              return (
                <Link key={href} href={href} style={{ textDecoration: 'none' }}>
                  <span style={{
                    fontSize: 11, fontWeight: active ? 700 : 500,
                    color: active ? '#8b5cf6' : '#6b7280',
                    padding: '4px 10px', borderRadius: 4,
                    background: active ? 'rgba(139,92,246,0.08)' : 'transparent',
                    border: active ? '1px solid rgba(139,92,246,0.18)' : '1px solid transparent',
                    transition: 'all 0.15s',
                    display: 'inline-block',
                  }}>
                    {label}
                  </span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right: email + auth */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 10, color: '#9ca3af', display: 'none' }} className="md-inline">
            {email ?? 'Not logged in'}
          </span>
          {/* inline so it shows on all sizes */}
          <span style={{ fontSize: 10, color: '#9ca3af' }}>
            {email ?? 'Not logged in'}
          </span>

          {email ? (
            <button
              onClick={logout}
              disabled={loggingOut}
              style={{
                padding: '5px 12px', borderRadius: 4,
                border: '1px solid #e5e7eb', background: '#fff',
                color: '#6b7280', cursor: loggingOut ? 'wait' : 'pointer',
                fontSize: 11, fontWeight: 600,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'all 0.15s',
              }}
            >
              {loggingOut ? 'Logging out…' : 'Logout'}
            </button>
          ) : (
            <Link href="/" style={{ textDecoration: 'none' }}>
              <button style={{
                padding: '5px 12px', borderRadius: 4, border: 'none',
                background: 'linear-gradient(135deg,#8b5cf6,#6366f1)',
                color: '#fff', cursor: 'pointer', fontSize: 11, fontWeight: 700,
                boxShadow: '0 2px 8px rgba(139,92,246,0.28)',
              }}>
                Login
              </button>
            </Link>
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
      `}</style>
    </header>
  )
}