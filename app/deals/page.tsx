'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Navigation } from '@/components/Navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabaseClient'
import { ensureWorkspace } from '@/lib/ensureWorkspace'

type DealRow = {
  id: string
  title: string
  status: string | null
  baseline_price: number | null
  final_price: number | null
  savings_amount: number | null
  savings_percent: number | null
  created_at: string
}

// ─── Shared card style ────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 6,
  border: '1px solid #e5e7eb',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

// ─── Background orbs ──────────────────────────────────────────────────────────
function BgDecor() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.055) 0%, transparent 70%)', top: -140, right: -120 }} />
      <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)', bottom: 60, left: -100 }} />
    </div>
  )
}

// ─── Deal card ────────────────────────────────────────────────────────────────
function DealCard({ d }: { d: DealRow }) {
  const [hov, setHov] = useState(false)
  const baseline   = d.baseline_price ?? 0
  const final      = d.final_price ?? null
  const savingsAmt = d.savings_amount ?? (final != null ? baseline - final : null)
  const savingsPct = d.savings_percent ?? (final != null && baseline > 0 ? ((baseline - final) / baseline) * 100 : null)
  const hasSavings = savingsAmt != null && savingsAmt > 0

  return (
    <Link href={`/deals/${d.id}`} style={{ textDecoration: 'none', display: 'block' }}>
      <div
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          ...card,
          padding: '14px 16px',
          transition: 'all 0.18s ease',
          boxShadow: hov ? '0 6px 20px rgba(139,92,246,0.10), 0 2px 6px rgba(0,0,0,0.04)' : '0 1px 3px rgba(0,0,0,0.06)',
          transform: hov ? 'translateY(-2px)' : 'translateY(0)',
          cursor: 'pointer',
          borderTop: `3px solid ${hasSavings ? '#10b981' : '#8b5cf6'}`,
        }}
      >
        {/* Title row */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 2, lineHeight: 1.3 }}>{d.title}</div>
          <div style={{ fontSize: 10, color: '#9ca3af' }}>{new Date(d.created_at).toLocaleDateString()}</div>
        </div>

        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Baseline</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>${baseline.toLocaleString()}</div>
          </div>
          <div>
            <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Final</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
              {final != null ? `$${Number(final).toLocaleString()}` : '—'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Savings</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: hasSavings ? '#059669' : '#111827', display: 'flex', alignItems: 'baseline', gap: 4 }}>
              {savingsAmt != null ? `$${Number(savingsAmt).toLocaleString()}` : '—'}
              {savingsPct != null && (
                <span style={{ fontSize: 10, fontWeight: 700, color: '#8b5cf6' }}>({Number(savingsPct).toFixed(1)}%)</span>
              )}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>Status</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#8b5cf6' }}>{d.status ?? 'Draft'}</div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #f3f4f6' }}>
          <div style={{ fontSize: 9, color: '#d1d5db', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 140 }}>{d.id}</div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: 3 }}>
            Open →
          </div>
        </div>
      </div>
    </Link>
  )
}

export default function DealsPage() {
  const [deals, setDeals] = useState<DealRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadDeals = async () => {
    setLoading(true)
    setErrorMsg(null)

    try {
      // Make sure workspace exists for this user (first login)
      await ensureWorkspace()

      // RLS ensures this only returns deals for the user's workspace
      const { data, error } = await supabase
        .from('deals')
        .select('id,title,status,baseline_price,final_price,savings_amount,savings_percent,created_at')
        .order('created_at', { ascending: false })

      if (error) throw error
      setDeals((data ?? []) as DealRow[])
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err?.message ?? 'Failed to load deals')
      setDeals([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDeals()
  }, [])

  return (
    <>
      <Navigation />
      <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif", color: '#111827', position: 'relative' }}>
        <BgDecor />

        <main style={{ position: 'relative', zIndex: 1, maxWidth: 920, margin: '0 auto', padding: '24px 20px 80px' }}>

          {/* ── Page header ── */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24 }}>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button
                onClick={loadDeals}
                disabled={loading}
                style={{ padding: '7px 14px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: loading ? 'wait' : 'pointer', fontSize: 11, fontWeight: 600, boxShadow: '0 1px 3px rgba(0,0,0,0.05)', transition: 'all 0.15s' }}
              >
                {loading ? 'Loading…' : '↻ Refresh'}
              </button>
              <Link href="/deals/new" style={{ textDecoration: 'none' }}>
                <button style={{ padding: '7px 14px', borderRadius: 4, border: 'none', background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: '#fff', cursor: 'pointer', fontSize: 11, fontWeight: 700, boxShadow: '0 3px 10px rgba(139,92,246,0.28)' }}>
                  + New Deal
                </button>
              </Link>
            </div>
          </div>

          {/* ── Error ── */}
          {errorMsg && (
            <div style={{ ...card, padding: '10px 16px', marginBottom: 16, background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.2)', fontSize: 11, color: '#dc2626' }}>
              {errorMsg}
            </div>
          )}

          {/* ── Loading state ── */}
          {loading ? (
            <div style={{ ...card, padding: '64px 32px', textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 4 }}>Loading deals…</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>Fetching from Supabase (workspace protected).</div>
            </div>

          /* ── Empty state ── */
          ) : deals.length === 0 ? (
            <div style={{ ...card, border: '1.5px dashed rgba(139,92,246,0.25)', padding: '64px 32px', textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📁</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 4 }}>No deals yet</div>
              <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 20 }}>Create your first deal to start uploading quotes.</div>
              <Link href="/deals/new" style={{ textDecoration: 'none' }}>
                <button style={{ padding: '9px 20px', borderRadius: 4, border: 'none', background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer', boxShadow: '0 3px 10px rgba(139,92,246,0.28)' }}>
                  Create a Deal
                </button>
              </Link>
            </div>

          /* ── Deal grid ── */
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {deals.map((d) => <DealCard key={d.id} d={d} />)}
            </div>
          )}

        </main>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        button:not(:disabled):hover { opacity: 0.82; }
      `}</style>
    </>
  )
}