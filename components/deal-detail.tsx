'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navigation } from '@/components/Navigation'
import { QuoteUpload } from '@/components/QuoteUpload'
import { QuoteCard } from '@/components/QuoteCard'
import { ComparisonTable } from '@/components/ComparisonTable'
import { SavingsTracker } from '@/components/SavingsTracker'
import { NegotiationEmailGenerator } from '@/components/NegotiationEmailGenerator'
import { supabase } from '@/lib/supabaseClient'
import { ensureWorkspace } from '@/lib/ensureWorkspace'

type DbDeal = {
  id: string
  title: string
  description: string | null
  primary_vendor: string | null
  baseline_price: number | null
  target_savings_percent: number | null
  status: string | null
  created_at: string
}

type DbQuote = {
  id: string
  deal_id: string
  source_type: 'pdf' | 'email_paste'
  file_path: string | null
  raw_text: string | null
  extracted_json: any | null
  vendor_name: string | null
  total_price: number | null
  currency: string | null
  created_at: string
}

const STATUS_OPTIONS = ['Draft', 'Comparing', 'Negotiating', 'Won'] as const

function money(n: any) {
  const num = typeof n === 'number' ? n : Number(n)
  if (!Number.isFinite(num)) return '0'
  return num.toLocaleString()
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 6,
  border: '1px solid #e5e7eb',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

const sectionLabel: React.CSSProperties = {
  fontSize: 9,
  color: '#9ca3af',
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  marginBottom: 14,
}

// ─── Section wrapper with left accent bar ─────────────────────────────────────
function Section({
  id,
  title,
  children,
  accent = '#8b5cf6',
}: {
  id: string
  title: string
  children: React.ReactNode
  accent?: string
}) {
  return (
    <div id={id} style={{ display: 'flex', flexDirection: 'column', gap: 10, scrollMarginTop: 72 }}>
      {/* Section header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 4 }}>
        <div style={{ width: 3, height: 18, borderRadius: 2, background: `linear-gradient(180deg, ${accent}, ${accent}88)`, flexShrink: 0 }} />
        <div style={{ fontSize: 12, fontWeight: 800, color: '#111827', letterSpacing: '-0.01em' }}>{title}</div>
      </div>
      {children}
    </div>
  )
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

export default function DealDetailPage({ dealId }: { dealId: string }) {
  const router = useRouter()
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('')

  const [deal, setDeal] = useState<DbDeal | null>(null)
  const [quotes, setQuotes] = useState<DbQuote[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [isExtractingAll, setIsExtractingAll] = useState(false)
  const [extractProgress, setExtractProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  })

  const refresh = async () => {
    setErrorMsg(null)
    setIsLoading(true)

    try {
      const workspaceId = await ensureWorkspace()

      const { data: dealData, error: dealErr } = await supabase
        .from('deals')
        .select('id,title,description,primary_vendor,baseline_price,target_savings_percent,status,created_at,workspace_id')
        .eq('id', dealId)
        .eq('workspace_id', workspaceId)
        .maybeSingle()

      if (dealErr) throw dealErr
      if (!dealData) throw new Error('Deal not found in your workspace.')

      const { data: quoteData, error: quoteErr } = await supabase
        .from('quotes')
        .select('*')
        .eq('deal_id', dealId)
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false })

      if (quoteErr) throw quoteErr

      setDeal(dealData as DbDeal)
      setQuotes((quoteData ?? []) as DbQuote[])

      setSelectedQuoteId((prev) => {
        if (!prev) return prev
        const stillExists = (quoteData ?? []).some((q: any) => q.id === prev)
        return stillExists ? prev : ''
      })
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err?.message ?? 'Failed to load deal.')
      setDeal(null)
      setQuotes([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId])

  const extractedCount = useMemo(() => quotes.filter((q) => !!q.extracted_json).length, [quotes])
  const pendingExtractCount = useMemo(() => quotes.filter((q) => !q.extracted_json).length, [quotes])

  const uiDeal = useMemo(() => {
    if (!deal) return null
    return {
      id: deal.id,
      name: deal.title,
      createdAt: deal.created_at,
      description: deal.description ?? '',
      primaryVendor: deal.primary_vendor ?? '',
      baselinePrice: Number(deal.baseline_price ?? 0),
      targetSavingsPercentage: Number(deal.target_savings_percent ?? 0),
      status: deal.status ?? 'Draft',
      quotes,
    }
  }, [deal, quotes])

  const selectedQuote = useMemo(() => {
    if (!selectedQuoteId) return null
    return quotes.find((q) => q.id === selectedQuoteId) ?? null
  }, [quotes, selectedQuoteId])

  const selectedQuoteVendor = useMemo(() => {
    const q: any = selectedQuote
    const extracted = q?.extracted_json
    return (
      q?.vendor_name ??
      extracted?.vendor_name ??
      extracted?.vendorName ??
      'Selected quote'
    )
  }, [selectedQuote])

  const selectedQuoteTotal = useMemo(() => {
    const q: any = selectedQuote
    const extracted = q?.extracted_json
    return (
      q?.total_price ??
      extracted?.total_price ??
      extracted?.totalPrice ??
      null
    )
  }, [selectedQuote])

  const updateStatus = async (newStatus: string) => {
    if (!deal) return
    setIsUpdatingStatus(true)
    try {
      const { error } = await supabase.from('deals').update({ status: newStatus }).eq('id', deal.id)
      if (error) throw error
      setDeal((prev) => (prev ? ({ ...prev, status: newStatus } as DbDeal) : prev))
    } catch (err: any) {
      console.error(err)
      alert(err?.message ?? 'Failed to update status')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const extractOneQuote = async (quoteId: string) => {
    const tryCall = async (body: any) => {
      const res = await fetch('/api/quotes/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      return res
    }
    let res = await tryCall({ quote_id: quoteId })
    if (!res.ok) res = await tryCall({ quoteId })
    if (!res.ok) res = await tryCall({ id: quoteId })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(text || `Extract failed for quote ${quoteId}`)
    }
    await res.json().catch(() => null)
  }

  const extractAllQuotes = async () => {
    const pending = quotes.filter((q) => !q.extracted_json)
    if (!pending.length) return
    setIsExtractingAll(true)
    setExtractProgress({ done: 0, total: pending.length })
    try {
      for (let i = 0; i < pending.length; i++) {
        const q = pending[i]
        await extractOneQuote(q.id)
        setExtractProgress({ done: i + 1, total: pending.length })
      }
      await refresh()
    } catch (err: any) {
      console.error(err)
      alert(err?.message ?? 'Extract all failed')
      await refresh()
    } finally {
      setIsExtractingAll(false)
      setExtractProgress({ done: 0, total: 0 })
    }
  }

  const handleSelectQuote = (quoteId: string) => {
    setSelectedQuoteId(quoteId)
  }

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <>
        <Navigation />
        <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
          <BgDecor />
          <main style={{ position: 'relative', zIndex: 1, maxWidth: 920, margin: '0 auto', padding: '24px 20px' }}>
            <div style={{ ...card, padding: '64px 32px', textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 4 }}>Loading deal…</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>Fetching deal and quotes from Supabase.</div>
            </div>
          </main>
        </div>
      </>
    )
  }

  // ── Not found ─────────────────────────────────────────────────────────────
  if (!uiDeal) {
    return (
      <>
        <Navigation />
        <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
          <BgDecor />
          <main style={{ position: 'relative', zIndex: 1, maxWidth: 920, margin: '0 auto', padding: '24px 20px', textAlign: 'center', paddingTop: 80 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#111827', marginBottom: 6 }}>Deal Not Found</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 24 }}>
              {errorMsg ?? "The deal you're looking for doesn't exist."}
            </div>
            <button
              onClick={() => router.push('/deals')}
              style={{ padding: '9px 20px', borderRadius: 4, border: 'none', background: 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer', boxShadow: '0 3px 10px rgba(139,92,246,0.28)' }}
            >
              Back to Deals
            </button>
          </main>
        </div>
      </>
    )
  }

  // ── Main ──────────────────────────────────────────────────────────────────
  return (
    <>
      <Navigation />
      <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif", color: '#111827', position: 'relative' }}>
        <BgDecor />

        {/* ── Sticky top bar ── */}
        <div style={{ position: 'sticky', top: 0, zIndex: 10, background: 'rgba(243,244,246,0.92)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #e5e7eb', padding: '10px 20px' }}>
          <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            {/* Left: back + title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <button
                onClick={() => router.back()}
                style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}
              >
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
              <div style={{ width: 1, height: 16, background: '#e5e7eb', flexShrink: 0 }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{uiDeal.name}</div>
            </div>

            {/* Right: jump links + status + refresh */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {/* Quick-jump anchors */}
              {['Quotes', 'Comparison', 'Savings', 'Negotiate'].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase()}`}
                  style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textDecoration: 'none', padding: '3px 8px', borderRadius: 4, background: '#fff', border: '1px solid #e5e7eb' }}
                >
                  {label}
                </a>
              ))}
              <div style={{ width: 1, height: 16, background: '#e5e7eb' }} />
              <select
                value={uiDeal.status}
                onChange={(e) => updateStatus(e.target.value)}
                disabled={isUpdatingStatus}
                style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 4, color: '#374151', fontWeight: 600, fontSize: 11, cursor: 'pointer', outline: 'none', padding: '4px 9px' }}
              >
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {isUpdatingStatus && <span style={{ fontSize: 10, color: '#9ca3af' }}>Saving…</span>}
              <button
                onClick={refresh}
                style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
              >
                ↻
              </button>
            </div>
          </div>
        </div>

        <main style={{ position: 'relative', zIndex: 1, maxWidth: 920, margin: '0 auto', padding: '20px 20px 80px', display: 'flex', flexDirection: 'column', gap: 28 }}>

          {/* ── Page title ── */}
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 3px', letterSpacing: '-0.01em' }}>{uiDeal.name}</h1>
            <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>{uiDeal.description}</p>
          </div>

          {/* ── Stat cards ── */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { icon: '📋', label: 'Status',        value: uiDeal.status,                             sub: undefined,                         accent: '#8b5cf6' },
              { icon: '📄', label: 'Quotes',         value: String(uiDeal.quotes.length),              sub: `${extractedCount} extracted`,       accent: '#6366f1' },
              { icon: '💵', label: 'Baseline',       value: `$${money(uiDeal.baselinePrice)}`,          sub: undefined,                         accent: '#ec4899' },
              { icon: '🎯', label: 'Target Savings', value: `${uiDeal.targetSavingsPercentage}%`,      sub: `$${money(uiDeal.baselinePrice * uiDeal.targetSavingsPercentage / 100)}`, accent: '#10b981' },
            ].map(({ icon, label, value, sub, accent }) => (
              <div key={label} style={{ ...card, flex: 1, minWidth: 0, padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 6, flexShrink: 0, background: `linear-gradient(135deg,${accent}20,${accent}0d)`, border: `1px solid ${accent}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{icon}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: label === 'Target Savings' ? '#8b5cf6' : '#111827', lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</div>
                    {sub && <div style={{ fontSize: 9, color: '#9ca3af', marginTop: 2 }}>{sub}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 1 — DEAL DETAILS
          ════════════════════════════════════════════════════════════════ */}
          <Section id="overview" title="Deal Details" accent="#6366f1">
            <div style={{ ...card, padding: '16px 18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px 28px' }}>
                {[
                  { label: 'Deal Name',      value: uiDeal.name },
                  { label: 'Primary Vendor', value: uiDeal.primaryVendor || '—' },
                  { label: 'Created',        value: new Date(uiDeal.createdAt).toLocaleDateString() },
                  { label: 'Status',         value: uiDeal.status },
                  { label: 'Baseline Price', value: `$${money(uiDeal.baselinePrice)}` },
                  { label: 'Target Savings', value: `${uiDeal.targetSavingsPercentage}% ($${money(uiDeal.baselinePrice * uiDeal.targetSavingsPercentage / 100)})` },
                ].map((item) => (
                  <div key={item.label}>
                    <div style={{ fontSize: 9, color: '#9ca3af', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 12 }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </Section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 2 — QUOTES
          ════════════════════════════════════════════════════════════════ */}
          <Section id="quotes" title="Quotes" accent="#8b5cf6">
            {/* Upload */}
            <QuoteUpload dealId={uiDeal.id} onUploaded={refresh as any} />

            {/* Bulk extract bar */}
            {uiDeal.quotes.length > 0 && (
              <div style={{ ...card, padding: '13px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#111827', marginBottom: 2 }}>Bulk actions</div>
                  <div style={{ fontSize: 10, color: '#9ca3af' }}>
                    Pending extraction: <span style={{ fontWeight: 700, color: '#374151' }}>{pendingExtractCount}</span>
                  </div>
                  {isExtractingAll && extractProgress.total > 0 && (
                    <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>
                      Extracting… {extractProgress.done}/{extractProgress.total}
                    </div>
                  )}
                </div>
                <button
                  onClick={extractAllQuotes}
                  disabled={isExtractingAll || pendingExtractCount === 0}
                  style={{ padding: '8px 16px', borderRadius: 4, border: 'none', fontWeight: 700, fontSize: 11, cursor: isExtractingAll || pendingExtractCount === 0 ? 'not-allowed' : 'pointer', background: isExtractingAll || pendingExtractCount === 0 ? '#f3f4f6' : 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: isExtractingAll || pendingExtractCount === 0 ? '#9ca3af' : '#fff', boxShadow: isExtractingAll || pendingExtractCount === 0 ? 'none' : '0 3px 10px rgba(139,92,246,0.28)', transition: 'all 0.18s' }}
                >
                  {isExtractingAll ? 'Extracting…' : pendingExtractCount === 0 ? 'All extracted' : 'Extract all quotes'}
                </button>
              </div>
            )}

            {/* Quote list or empty state */}
            {uiDeal.quotes.length === 0 ? (
              <div style={{ ...card, border: '1.5px dashed rgba(139,92,246,0.25)', padding: '48px 32px', textAlign: 'center' }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>📄</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 4 }}>No quotes yet</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>Upload your first quote to get started</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 11, color: '#9ca3af' }}>
                    Click a quote to select it — selection flows into Savings &amp; Negotiation below
                  </div>
                  {selectedQuoteId && (
                    <button
                      onClick={() => setSelectedQuoteId('')}
                      style={{ padding: '4px 11px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: 'pointer', fontSize: 10, fontWeight: 600 }}
                    >
                      Clear selection
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 10 }}>
                  {uiDeal.quotes.map((quote: any) => (
                    <QuoteCard
                      key={quote.id}
                      onExtracted={refresh}
                      quote={quote}
                      isSelected={selectedQuoteId === quote.id}
                      onSelect={() => handleSelectQuote(quote.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 3 — COMPARISON (only when 2+ extracted)
          ════════════════════════════════════════════════════════════════ */}
          {extractedCount >= 2 && (
            <Section id="comparison" title="Quote Comparison" accent="#6366f1">
              <ComparisonTable quotes={uiDeal.quotes as any} />
            </Section>
          )}

          {/* ════════════════════════════════════════════════════════════════
              SECTION 4 — SAVINGS
          ════════════════════════════════════════════════════════════════ */}
          <Section id="savings" title="Savings Tracker" accent="#10b981">
            {/* Selected quote context banner */}
            {selectedQuoteId ? (
              <div style={{ ...card, padding: '10px 16px', background: 'rgba(16,185,129,0.03)', border: '1px solid rgba(16,185,129,0.18)', fontSize: 11, color: '#374151', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', flexShrink: 0, display: 'inline-block' }} />
                Using quote from <span style={{ fontWeight: 700 }}>{selectedQuoteVendor}</span>
                {selectedQuoteTotal != null
                  ? <span style={{ color: '#9ca3af' }}>— ${money(selectedQuoteTotal)}</span>
                  : <span style={{ color: '#9ca3af' }}>— (not extracted yet)</span>}
              </div>
            ) : (
              <div style={{ ...card, padding: '10px 16px', border: '1px dashed #e5e7eb', fontSize: 11, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#e5e7eb', flexShrink: 0, display: 'inline-block' }} />
                Select a quote above to calculate savings
              </div>
            )}
            <SavingsTracker
              dealId={uiDeal.id}
              baselinePrice={uiDeal.baselinePrice}
              selectedQuoteId={selectedQuoteId}
              allQuotes={uiDeal.quotes as any}
            />
          </Section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 5 — NEGOTIATE
          ════════════════════════════════════════════════════════════════ */}
          <Section id="negotiate" title="Negotiation Email" accent="#ec4899">
            {!selectedQuoteId && (
              <div style={{ ...card, padding: '12px 16px', border: '1px dashed #e5e7eb', fontSize: 11, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#e5e7eb', flexShrink: 0, display: 'inline-block' }} />
                Select a quote above so we know which vendor to negotiate with
              </div>
            )}
            <NegotiationEmailGenerator
              deal={uiDeal as any}
              selectedQuote={(uiDeal.quotes as any).find((q: any) => q.id === selectedQuoteId)}
            />
          </Section>

        </main>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        button:not(:disabled):hover { opacity: 0.82; }
        a:hover { opacity: 0.75; }
      `}</style>
    </>
  )
}