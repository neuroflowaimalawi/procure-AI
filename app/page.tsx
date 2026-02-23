'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

// ─── Background orbs ──────────────────────────────────────────────────────────
function BgDecor() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 70%)', top: -140, right: -120 }} />
      <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)', bottom: 60, left: -100 }} />
    </div>
  )
}

export default function LoginPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [focused, setFocused] = useState(false)

  // ✅ check auth on mount
  useEffect(() => {
    const check = async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session) {
        router.replace('/deals')
      } else {
        setCheckingAuth(false)
      }
    }
    check()
  }, [router])

  const login = async () => {
    if (!email) return alert('Enter email')
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_URL}/auth/callback`,
      },
    })
    setLoading(false)
    if (error) return alert(error.message)
    setSent(true)
  }

  // ✅ prevent flash before auth check
  if (checkingAuth) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
        <BgDecor />
        <div style={{ position: 'relative', zIndex: 1, fontSize: 11, color: '#9ca3af' }}>Checking session…</div>
      </div>
    )
  }

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif", position: 'relative' }}>
      <BgDecor />

      <div style={{ position: 'relative', zIndex: 1, width: 340 }}>

        {/* Logo mark */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 28 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', boxShadow: '0 4px 14px rgba(139,92,246,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, marginBottom: 12 }}>✦</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#111827', letterSpacing: '-0.01em' }}>ProcureAI</div>
          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 3 }}>Sign in to your workspace</div>
        </div>

        {/* Card */}
        <div style={{ background: '#fff', borderRadius: 6, border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: '24px 24px 20px' }}>

          {!sent ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 9, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onKeyDown={(e) => e.key === 'Enter' && login()}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 4,
                    border: focused ? '1px solid #8b5cf6' : '1px solid #e5e7eb',
                    boxShadow: focused ? '0 0 0 3px rgba(139,92,246,0.1)' : 'none',
                    background: '#fff',
                    color: '#111827',
                    fontSize: 12,
                    fontFamily: "'DM Sans','Segoe UI',sans-serif",
                    outline: 'none',
                    transition: 'border-color 0.15s, box-shadow 0.15s',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                onClick={login}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: 4,
                  border: 'none',
                  cursor: loading ? 'wait' : 'pointer',
                  fontWeight: 700,
                  fontSize: 12,
                  fontFamily: "'DM Sans','Segoe UI',sans-serif",
                  background: loading ? '#f3f4f6' : 'linear-gradient(135deg,#8b5cf6,#6366f1)',
                  color: loading ? '#9ca3af' : '#fff',
                  boxShadow: loading ? 'none' : '0 3px 10px rgba(139,92,246,0.28)',
                  transition: 'all 0.18s',
                }}
              >
                {loading ? 'Sending link…' : 'Send link →'}
              </button>

              <div style={{ fontSize: 10, color: '#9ca3af', textAlign: 'center', lineHeight: 1.5 }}>
                We'll send a one-time login link to your email. No password needed.
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: 28, marginBottom: 12 }}>📩</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 6 }}>Check your email</div>
              <div style={{ fontSize: 11, color: '#9ca3af', lineHeight: 1.6 }}>
                We sent a link to <span style={{ fontWeight: 600, color: '#374151' }}>{email}</span>. Click it to sign in.
              </div>
              <button
                onClick={() => setSent(false)}
                style={{ marginTop: 16, background: 'none', border: 'none', color: '#8b5cf6', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
              >
                ← Use a different email
              </button>
            </div>
          )}
        </div>

      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input::placeholder { color: #d1d5db; }
        button:not(:disabled):hover { opacity: 0.82; }
      `}</style>
    </div>
  )
}