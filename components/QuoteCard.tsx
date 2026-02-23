'use client'

import { useState } from 'react'
import { Button } from './ui/button'

interface QuoteCardProps {
  quote: any
  isSelected?: boolean
  onSelect?: () => void
  onExtracted?: () => void
}

export function QuoteCard({ onExtracted, quote, isSelected, onSelect }: QuoteCardProps) {
  const [isExtracting, setIsExtracting] = useState(false)

  const extractNow = async (e: React.MouseEvent) => {
    // prevent selecting the card when clicking Extract
    e.preventDefault()
    e.stopPropagation()

    setIsExtracting(true)
    try {
      const call = async (body: any) =>
        fetch('/api/quotes/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })

      let res = await call({ quote_id: quote.id })
      if (!res.ok) res = await call({ quoteId: quote.id })
      if (!res.ok) res = await call({ id: quote.id })

      let json: any = null
      try {
        json = await res.json()
      } catch {}

      if (!res.ok) throw new Error(json?.error || json?.message || 'Extraction failed')
      if (json && json.ok === false) throw new Error(json.error || 'Extraction failed')

      onExtracted?.()
    } catch (err: any) {
      alert(err?.message || 'Extraction failed')
    } finally {
      setIsExtracting(false)
    }
  }

  // ✅ use both onMouseDown + onClick (covers weird overlay/click issues)
  const selectNow = (e: React.MouseEvent) => {
    e.preventDefault()
    onSelect?.()
  }

  const extracted = quote?.extractedData ?? quote?.extracted_json ?? null

  const risks: any[] = extracted?.risks ?? extracted?.key_risks ?? extracted?.keyRisks ?? []

  const vendorName =
    quote?.vendorName ??
    quote?.vendor_name ??
    extracted?.vendor_name ??
    extracted?.vendorName ??
    'Unknown vendor'

  const totalPrice =
    quote?.totalPrice ??
    quote?.total_price ??
    extracted?.total_price ??
    extracted?.totalPrice ??
    null

  const currency = quote?.currency ?? extracted?.currency ?? 'USD'

  const riskScore = Array.isArray(risks) ? Math.min(risks.length * 20, 100) : 0

  return (
    <div
      role="button"
      tabIndex={0}
      onMouseDown={selectNow}
      onClick={selectNow}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect?.()
        }
      }}
      className={`w-full text-left rounded-xl bg-card shadow-sm transition cursor-pointer select-none border border-border/50 ${
        isSelected ? 'ring-2 ring-primary' : 'hover:shadow-md'
      }`}
    >
      <div className="pt-6 px-6 pb-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-semibold text-foreground flex items-center gap-2">
              <span className="truncate">{vendorName}</span>
              {isSelected ? (
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary/15 text-primary">
                  Selected
                </span>
              ) : null}
            </div>

            <div className="text-xs text-muted-foreground">
              {quote?.source_type === 'pdf' ? 'PDF upload' : 'Email paste'} •{' '}
              {quote?.created_at ? new Date(quote.created_at).toLocaleDateString() : ''}
            </div>

            <div className="mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={extractNow}
                disabled={isExtracting}
              >
                {isExtracting ? 'Extracting…' : quote?.extracted_json ? 'Re-extract' : 'Extract'}
              </Button>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-sm font-semibold text-foreground">
              {totalPrice != null ? `${currency} ${Number(totalPrice).toLocaleString()}` : 'Not extracted'}
            </div>
            <div className="text-xs text-muted-foreground">Risk: {riskScore}/100</div>
          </div>
        </div>

        {Array.isArray(risks) && risks.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {risks.slice(0, 3).map((r, idx) => (
              <span
                key={`${idx}-${String(r)}`}
                className="text-xs px-2 py-1 rounded-full bg-destructive/10 text-destructive"
              >
                {String(r)}
              </span>
            ))}
            {risks.length > 3 ? (
              <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                +{risks.length - 3} more
              </span>
            ) : null}
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">
            No extracted data yet — upload is saved. Extraction comes next.
          </div>
        )}
      </div>
    </div>
  )
}