'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabaseClient'
import { Quote } from '@/lib/types'

interface SavingsTrackerProps {
  dealId: string
  baselinePrice: number
  selectedQuoteId?: string
  allQuotes: Quote[]
  onSaved?: () => void
}

function toNumber(v: any, fallback = 0) {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : fallback
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 6,
  border: '1px solid #e5e7eb',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 9,
  fontWeight: 700,
  color: '#9ca3af',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  marginBottom: 5,
}

export function SavingsTracker({
  dealId,
  baselinePrice,
  selectedQuoteId,
  allQuotes,
  onSaved,
}: SavingsTrackerProps) {
  const [dbFinalPrice, setDbFinalPrice]     = useState<number | null>(null)
  const [finalPriceInput, setFinalPriceInput] = useState<string>('')
  const [isEditing, setIsEditing]           = useState(false)
  const [isSaving, setIsSaving]             = useState(false)
  const [loadingDb, setLoadingDb]           = useState(true)
  const [inputFocused, setInputFocused]     = useState(false)

  const selectedQuote = useMemo(
    () => allQuotes.find((q: any) => q.id === selectedQuoteId),
    [allQuotes, selectedQuoteId]
  )

  // Read saved final_price from DB
  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoadingDb(true)
      const { data, error } = await supabase
        .from('deals')
        .select('final_price')
        .eq('id', dealId)
        .single()

      if (!mounted) return
      if (error) {
        console.error(error)
        setDbFinalPrice(null)
      } else {
        const fp = data?.final_price == null ? null : toNumber(data.final_price, 0)
        setDbFinalPrice(fp)
      }
      setLoadingDb(false)
    })()

    return () => { mounted = false }
  }, [dealId])

  const computedFinal = useMemo(() => {
    const inputNum = finalPriceInput.trim() ? toNumber(finalPriceInput, NaN) : NaN
    if (isEditing && Number.isFinite(inputNum)) return inputNum
    if (dbFinalPrice != null) return dbFinalPrice
    const qPrice =
      (selectedQuote as any)?.extractedData?.pricing?.totalPrice ??
      (selectedQuote as any)?.total_price ??
      (selectedQuote as any)?.extracted_json?.total_price ??
      null
    return qPrice != null ? toNumber(qPrice, 0) : null
  }, [dbFinalPrice, finalPriceInput, isEditing, selectedQuote])

  const baseline = toNumber(baselinePrice, 0)

  const savings = useMemo(() => {
    if (baseline <= 0 || computedFinal == null) return null
    const savingsAmount  = baseline - computedFinal
    const savingsPercent = (savingsAmount / baseline) * 100
    return { savingsAmount, savingsPercent }
  }, [baseline, computedFinal])

  const startEdit = (prefill?: number | null) => {
    setIsEditing(true)
    if (prefill != null && Number.isFinite(prefill)) setFinalPriceInput(String(prefill))
    else setFinalPriceInput('')
  }

  const saveFinalPrice = async () => {
    const fp = toNumber(finalPriceInput, NaN)
    if (!Number.isFinite(fp) || fp <= 0) {
      alert('Please enter a valid final price (greater than 0).')
      return
    }
    if (baseline <= 0) {
      alert('Baseline price is 0. Please set a baseline price when creating the deal.')
      return
    }

    const savingsAmount  = baseline - fp
    const savingsPercent = (savingsAmount / baseline) * 100

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('deals')
        .update({ final_price: fp, savings_amount: savingsAmount, savings_percent: savingsPercent })
        .eq('id', dealId)

      if (error) throw error

      setDbFinalPrice(fp)
      setIsEditing(false)
      onSaved?.()
    } catch (e: any) {
      console.error(e)
      alert(e?.message ?? 'Failed to save final price.')
    } finally {
      setIsSaving(false)
    }
  }

  const hasSavings = savings && savings.savingsAmount > 0

  return (
    <div style={card}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 3, height: 14, borderRadius: 2, background: 'linear-gradient(180deg,#10b981,#6366f1)', flexShrink: 0 }} />
        <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>Savings Summary</div>
      </div>

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* ── Baseline / arrow / Final row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 32px 1fr', alignItems: 'center', gap: 8 }}>
          {/* Baseline */}
          <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 4, padding: '12px 14px' }}>
            <div style={labelStyle}>Baseline</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', lineHeight: 1 }}>
              ${baseline.toLocaleString()}
            </div>
          </div>

          {/* Arrow */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" fill="none" stroke="#9ca3af" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </div>

          {/* Final */}
          <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 4, padding: '12px 14px' }}>
            <div style={labelStyle}>Final</div>
            {loadingDb ? (
              <div style={{ fontSize: 22, fontWeight: 800, color: '#9ca3af', lineHeight: 1 }}>…</div>
            ) : computedFinal == null ? (
              <div style={{ fontSize: 16, fontWeight: 700, color: '#d1d5db', lineHeight: 1 }}>Not set</div>
            ) : (
              <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', lineHeight: 1 }}>
                ${computedFinal.toLocaleString()}
              </div>
            )}
            <div style={{ fontSize: 9, color: '#9ca3af', marginTop: 4 }}>
              {dbFinalPrice != null
                ? '✓ Saved'
                : selectedQuoteId
                  ? 'From selected quote'
                  : 'Select a quote or enter manually'}
            </div>
          </div>
        </div>

        {/* ── Savings highlight ── */}
        <div style={{
          padding: '14px 16px',
          background: hasSavings ? 'rgba(16,185,129,0.04)' : '#f9fafb',
          border: `1px solid ${hasSavings ? 'rgba(16,185,129,0.2)' : '#e5e7eb'}`,
          borderRadius: 4,
        }}>
          <div style={labelStyle}>Total Savings Achieved</div>
          {savings ? (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: hasSavings ? '#059669' : '#dc2626', lineHeight: 1 }}>
                ${savings.savingsAmount.toLocaleString()}
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: hasSavings ? '#059669' : '#dc2626' }}>
                ({savings.savingsPercent.toFixed(1)}%)
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 11, color: '#9ca3af' }}>
              Set a baseline price and final price to calculate savings.
            </div>
          )}
        </div>

        {/* ── Controls ── */}
        <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#111827' }}>Set Final Price</div>

          {!isEditing ? (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => startEdit(dbFinalPrice ?? (computedFinal ?? null))}
                  style={{ flex: 1, padding: '8px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#374151', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
                >
                  Edit Final Price
                </button>
                {selectedQuote && (
                  <button
                    onClick={() => startEdit(computedFinal ?? null)}
                    style={{ flex: 1, padding: '8px', borderRadius: 4, border: '1px solid rgba(139,92,246,0.25)', background: 'rgba(139,92,246,0.04)', color: '#8b5cf6', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
                  >
                    Use Selected Quote
                  </button>
                )}
              </div>
              <div style={{ fontSize: 10, color: '#9ca3af', lineHeight: 1.5 }}>
                Savings only become "real" when you save the final price (after negotiation).
              </div>
            </>
          ) : (
            <>
              <div>
                <label style={labelStyle} htmlFor="finalPriceInput">Enter Final Price</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#9ca3af', pointerEvents: 'none' }}>$</span>
                  <input
                    id="finalPriceInput"
                    type="number"
                    value={finalPriceInput}
                    onChange={(e) => setFinalPriceInput(e.target.value)}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    placeholder="0.00"
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 22px',
                      borderRadius: 4,
                      border: inputFocused ? '1px solid #8b5cf6' : '1px solid #e5e7eb',
                      boxShadow: inputFocused ? '0 0 0 3px rgba(139,92,246,0.1)' : 'none',
                      background: '#fff',
                      color: '#111827',
                      fontSize: 12,
                      fontFamily: "'DM Sans','Segoe UI',sans-serif",
                      outline: 'none',
                      transition: 'border-color 0.15s, box-shadow 0.15s',
                      boxSizing: 'border-box' as const,
                    }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={saveFinalPrice}
                  disabled={isSaving}
                  style={{ flex: 1, padding: '8px', borderRadius: 4, border: 'none', cursor: isSaving ? 'wait' : 'pointer', fontWeight: 700, fontSize: 11, fontFamily: "'DM Sans','Segoe UI',sans-serif", background: isSaving ? '#f3f4f6' : 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: isSaving ? '#9ca3af' : '#fff', boxShadow: isSaving ? 'none' : '0 3px 10px rgba(139,92,246,0.28)', transition: 'all 0.18s' }}
                >
                  {isSaving ? 'Saving…' : 'Save Price'}
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  style={{ flex: 1, padding: '8px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>

        {/* ── Info banner ── */}
        <div style={{ padding: '9px 12px', background: 'rgba(139,92,246,0.04)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: 4, fontSize: 10, color: '#6b7280', lineHeight: 1.6 }}>
          <strong style={{ color: '#374151' }}>How it works:</strong> Baseline = what you pay today. Final = what you negotiated. Savings = Baseline − Final. We store Final + Savings in the deal so your dashboard reflects it.
        </div>

      </div>
    </div>
  )
}