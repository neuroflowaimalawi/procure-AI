'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Quote, Deal } from '@/lib/types'
import { supabase } from '@/lib/supabaseClient'

interface NegotiationEmailGeneratorProps {
  deal: Deal
  selectedQuote?: Quote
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

const readonlyField: React.CSSProperties = {
  padding: '7px 10px',
  background: '#f9fafb',
  border: '1px solid #e5e7eb',
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 600,
  color: '#111827',
}

export function NegotiationEmailGenerator({ deal, selectedQuote }: NegotiationEmailGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedEmail, setGeneratedEmail] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [notes, setNotes] = useState('')
  const [notesFocused, setNotesFocused] = useState(false)

  const extracted = useMemo(() => {
    return (selectedQuote as any)?.extractedData ?? (selectedQuote as any)?.extracted_json ?? null
  }, [selectedQuote])

  const vendorName =
    (selectedQuote as any)?.vendor_name ??
    extracted?.vendor_name ??
    extracted?.vendorName ??
    'No quote selected'

  const totalPrice =
    (selectedQuote as any)?.total_price ??
    extracted?.total_price ??
    extracted?.pricing?.totalPrice ??
    null

  const targetSavings =
    (deal as any)?.target_savings_percentage ??
    (deal as any)?.targetSavingsPercentage ??
    0

  const generateEmail = async () => {
    if (!selectedQuote) {
      alert('Please select a quote first')
      return
    }

    setIsGenerating(true)
    try {
      const res = await fetch('/api/negotiation-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deal_id: (deal as any).id,
          quote_id: (selectedQuote as any).id,
          notes: notes.trim() || undefined,
        }),
      })

      const json = await res.json()
      if (!json.ok) throw new Error(json.error || 'Failed to generate email')

      setGeneratedEmail(json.email)

      await supabase.from('deals').update({ negotiation_generated: true }).eq('id', deal.id)
      await fetch('/api/deals/recalc-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId: deal.id }),
      })

      await fetch('/api/deals/recalc-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId: deal.id }),
      })
    } catch (err: any) {
      alert(err?.message || 'Failed to generate email')
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedEmail)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadEmail = () => {
    const element = document.createElement('a')
    const file = new Blob([generatedEmail], { type: 'text/plain' })
    element.href = URL.createObjectURL(file)
    element.download = `negotiation-${(deal as any).id}.txt`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  return (
    <div style={card}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 3, height: 14, borderRadius: 2, background: 'linear-gradient(180deg,#ec4899,#8b5cf6)', flexShrink: 0 }} />
        <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>Generate Negotiation Email</div>
      </div>

      <div style={{ padding: '16px 18px' }}>
        {!generatedEmail ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Info banner */}
            <div style={{ padding: '10px 12px', background: 'rgba(139,92,246,0.04)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: 4, fontSize: 11, color: '#6b7280', lineHeight: 1.5 }}>
              Generates a negotiation email using your deal details + the selected quote's extracted terms.
            </div>

            {/* Context fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px' }}>
              <div>
                <div style={labelStyle}>Deal Name</div>
                <div style={readonlyField}>{(deal as any).title ?? (deal as any).name}</div>
              </div>
              <div>
                <div style={labelStyle}>Vendor</div>
                <div style={{ ...readonlyField, color: selectedQuote ? '#111827' : '#9ca3af' }}>{vendorName}</div>
              </div>
              <div>
                <div style={labelStyle}>Quote Total</div>
                <div style={{ ...readonlyField, color: totalPrice != null ? '#059669' : '#9ca3af', fontWeight: totalPrice != null ? 700 : 500 }}>
                  {totalPrice != null ? `$${Number(totalPrice).toLocaleString()}` : 'Not extracted'}
                </div>
              </div>
              <div>
                <div style={labelStyle}>Target Savings</div>
                <div style={{ ...readonlyField, color: '#8b5cf6' }}>{targetSavings}%</div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <div style={labelStyle}>Extra notes <span style={{ color: '#d1d5db', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— optional</span></div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onFocus={() => setNotesFocused(true)}
                onBlur={() => setNotesFocused(false)}
                placeholder="E.g. Ask for 10% discount, remove auto-renew, reduce cancellation to 30 days…"
                rows={3}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 4,
                  border: notesFocused ? '1px solid #8b5cf6' : '1px solid #e5e7eb',
                  boxShadow: notesFocused ? '0 0 0 3px rgba(139,92,246,0.1)' : 'none',
                  background: '#fff',
                  color: '#111827',
                  fontSize: 12,
                  fontFamily: "'DM Sans','Segoe UI',sans-serif",
                  outline: 'none',
                  resize: 'vertical',
                  lineHeight: 1.6,
                  transition: 'border-color 0.15s, box-shadow 0.15s',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Generate button */}
            <button
              onClick={generateEmail}
              disabled={!selectedQuote || isGenerating}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: 4,
                border: 'none',
                cursor: !selectedQuote || isGenerating ? 'not-allowed' : 'pointer',
                fontWeight: 700,
                fontSize: 12,
                fontFamily: "'DM Sans','Segoe UI',sans-serif",
                background: !selectedQuote || isGenerating ? '#f3f4f6' : 'linear-gradient(135deg,#8b5cf6,#6366f1)',
                color: !selectedQuote || isGenerating ? '#9ca3af' : '#fff',
                boxShadow: !selectedQuote || isGenerating ? 'none' : '0 3px 10px rgba(139,92,246,0.28)',
                transition: 'all 0.18s',
              }}
            >
              {isGenerating ? 'Generating…' : '✦ Generate Email'}
            </button>
          </div>

        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Generated email display */}
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 4, padding: '14px', maxHeight: 340, overflowY: 'auto', borderTop: '3px solid #8b5cf6' }}>
              <pre style={{ fontSize: 11, lineHeight: 1.8, color: '#374151', fontFamily: "'DM Mono','Fira Mono',monospace", margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {generatedEmail}
              </pre>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={copyToClipboard}
                style={{ flex: 1, padding: '8px', borderRadius: 4, border: '1px solid #e5e7eb', background: copied ? 'rgba(16,185,129,0.05)' : '#fff', color: copied ? '#059669' : '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 700, transition: 'all 0.15s', borderColor: copied ? 'rgba(16,185,129,0.3)' : '#e5e7eb' }}
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
              <button
                onClick={downloadEmail}
                style={{ flex: 1, padding: '8px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
              >
                Download
              </button>
            </div>

            <button
              onClick={() => setGeneratedEmail('')}
              style={{ width: '100%', padding: '8px', borderRadius: 4, border: '1px solid rgba(139,92,246,0.2)', background: 'rgba(139,92,246,0.04)', color: '#8b5cf6', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
            >
              ← Generate New Email
            </button>

            {/* Tip */}
            <div style={{ padding: '9px 12px', background: 'rgba(139,92,246,0.04)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: 4, fontSize: 10, color: '#6b7280', lineHeight: 1.5 }}>
              <strong style={{ color: '#374151' }}>Tip:</strong> Edit before sending. Keep requests specific and ask for a revised quote.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}