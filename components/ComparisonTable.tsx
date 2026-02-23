'use client'

import { Quote } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface ComparisonTableProps {
  quotes: Quote[]
}

type Extracted = any

function getExtracted(q: any): Extracted | null {
  // supports both old mock (extractedData) and Supabase (extracted_json)
  return (q?.extractedData ?? q?.extracted_json ?? null) as any
}

function getVendorName(q: any): string {
  const ex = getExtracted(q)
  return (
    q?.vendor_name ??
    ex?.vendor_name ??
    ex?.vendorName ??
    q?.extractedData?.vendorName ??
    'Unknown vendor'
  )
}

function getTotalPrice(q: any): number | null {
  const ex = getExtracted(q)
  const v =
    q?.total_price ??
    ex?.total_price ??
    ex?.totalPrice ??
    q?.extractedData?.pricing?.totalPrice

  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

function getCurrency(q: any): string {
  const ex = getExtracted(q)
  return q?.currency ?? ex?.currency ?? 'USD'
}

function getContractLengthMonths(q: any): number | null {
  const ex = getExtracted(q)

  // Supabase extractor schema: contract_term can be "12_months", "24_months", "monthly", "annual", "unknown"
  const ct = ex?.contract_term ?? ex?.contractTerms?.contractLength ?? q?.extractedData?.contractTerms?.contractLength

  if (typeof ct === 'number') return ct

  if (typeof ct === 'string') {
    if (ct.includes('24')) return 24
    if (ct.includes('12')) return 12
    if (ct === 'annual') return 12
    if (ct === 'monthly') return 1
  }

  return null
}

function getPaymentTerms(q: any): string {
  const ex = getExtracted(q)
  return (
    ex?.payment_terms ??
    q?.extractedData?.contractTerms?.paymentTerms ??
    'N/A'
  )
}

function getAutoRenew(q: any): boolean {
  const ex = getExtracted(q)

  // Supabase schema: renewal_clause.has_auto_renew
  const v =
    ex?.renewal_clause?.has_auto_renew ??
    q?.extractedData?.contractTerms?.autoRenewal

  return Boolean(v)
}

function getCancelNoticeDays(q: any): number | null {
  const ex = getExtracted(q)

  const v =
    ex?.cancellation_notice_days ??
    q?.extractedData?.contractTerms?.cancellationNotice

  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

function getHiddenFees(q: any): boolean {
  const ex = getExtracted(q)
  return Boolean(ex?.hidden_fees?.has_hidden_fees)
}

function getRisks(q: any): string[] {
  const ex = getExtracted(q)
  const risks =
    ex?.key_risks ??
    ex?.risks ??
    q?.extractedData?.risks ??
    []

  if (!Array.isArray(risks)) return []
  return risks.map((r) => String(r))
}

function calcTermScore(q: any): number {
  // Lower = better terms
  let score = 0

  const risks = getRisks(q).map((r) => r.toLowerCase())
  const autoRenew = getAutoRenew(q)
  const hiddenFees = getHiddenFees(q)
  const notice = getCancelNoticeDays(q)
  const months = getContractLengthMonths(q)

  if (autoRenew || risks.some(r => r.includes('auto'))) score += 30
  if (hiddenFees || risks.some(r => r.includes('hidden'))) score += 25
  if (risks.some(r => r.includes('early'))) score += 20
  if (risks.some(r => r.includes('price increase'))) score += 10

  if (typeof notice === 'number') {
    if (notice > 60) score += 25
    else if (notice >= 30) score += 15
    else if (notice >= 1) score += 5
  } else {
    score += 8 // unknown notice is mildly risky
  }

  if (typeof months === 'number') {
    if (months >= 24) score += 10
    else if (months >= 12) score += 5
  } else {
    score += 5 // unknown term
  }

  return score
}

export function ComparisonTable({ quotes }: ComparisonTableProps) {
  // Only compare quotes that have extracted data (Week 1 UX)
  const extractedQuotes = quotes.filter((q: any) => {
    const ex = getExtracted(q)
    return Boolean(ex) && (getTotalPrice(q) !== null || getVendorName(q) !== 'Unknown vendor')
  })

  if (extractedQuotes.length < 2) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground text-sm">
            Extract at least 2 quotes to compare vendors
          </p>
        </CardContent>
      </Card>
    )
  }

  const priced = extractedQuotes
    .map((q: any) => ({ id: q.id, price: getTotalPrice(q) }))
    .filter((x) => typeof x.price === 'number') as { id: string; price: number }[]

  const minPrice = priced.length ? Math.min(...priced.map((p) => p.price)) : null
  const maxPrice = priced.length ? Math.max(...priced.map((p) => p.price)) : null

  const cheapestId =
    minPrice === null ? null : priced.find((p) => p.price === minPrice)?.id ?? null

  const termScores = extractedQuotes.map((q: any) => ({
    id: q.id,
    score: calcTermScore(q),
  }))
  const bestTermsId = termScores.sort((a, b) => a.score - b.score)[0]?.id ?? null

  const comparisonRows = [
    {
      label: 'Total Price',
      getValue: (q: any) => {
        const p = getTotalPrice(q)
        const c = getCurrency(q)
        return p === null ? 'N/A' : `${c} ${p.toLocaleString()}`
      },
      highlight: true,
    },
    {
      label: 'Contract Length',
      getValue: (q: any) => {
        const m = getContractLengthMonths(q)
        return m === null ? 'N/A' : `${m} months`
      },
    },
    {
      label: 'Payment Terms',
      getValue: (q: any) => getPaymentTerms(q),
    },
    {
      label: 'Auto Renewal',
      getValue: (q: any) => (getAutoRenew(q) ? 'Yes' : 'No'),
      alertIfTrue: (q: any) => getAutoRenew(q),
    },
    {
      label: 'Hidden Fees',
      getValue: (q: any) => (getHiddenFees(q) ? 'Yes' : 'No'),
      alertIfTrue: (q: any) => getHiddenFees(q),
    },
    {
      label: 'Cancellation Notice',
      getValue: (q: any) => {
        const d = getCancelNoticeDays(q)
        return d === null ? 'N/A' : `${d} days`
      },
      alertIfTrue: (q: any) => {
        const d = getCancelNoticeDays(q)
        return typeof d === 'number' && d >= 60
      },
    },
    {
      label: 'Terms Score',
      getValue: (q: any) => String(calcTermScore(q)),
      highlightTerms: true,
    },
  ]

  return (
    <div className="space-y-4">
      <Card className="border-0 shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">Vendor Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                    Comparison
                  </th>
                  {extractedQuotes.map((quote: any) => (
                    <th
                      key={quote.id}
                      className="text-left py-3 px-4 font-medium text-foreground"
                    >
                      <div className="font-semibold">{getVendorName(quote)}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Quote #{String(quote.id).slice(0, 8)}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {cheapestId === quote.id ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary/20 text-primary">
                            Cheapest
                          </span>
                        ) : null}
                        {bestTermsId === quote.id ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600">
                            Best terms
                          </span>
                        ) : null}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {comparisonRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-border hover:bg-muted/30 transition"
                  >
                    <td className="py-3 px-4 font-medium text-foreground">
                      {row.label}
                    </td>

                    {extractedQuotes.map((quote: any) => {
                      const value = row.getValue(quote)
                      const isAlerted = row.alertIfTrue?.(quote)

                      const total = getTotalPrice(quote)
                      const isLowest =
                        row.highlight && minPrice !== null && total === minPrice
                      const isHighest =
                        row.highlight && maxPrice !== null && total === maxPrice

                      const isBestTerms =
                        row.label === 'Terms Score' && bestTermsId === quote.id

                      return (
                        <td
                          key={quote.id}
                          className={`py-3 px-4 ${
                            isAlerted ? 'bg-destructive/5 text-destructive font-medium' : ''
                          } ${isLowest ? 'bg-primary/5 text-primary font-medium' : ''} ${
                            isHighest ? 'bg-muted/50 text-muted-foreground' : ''
                          } ${isBestTerms ? 'bg-emerald-500/10 text-emerald-700 font-medium' : ''}`}
                        >
                          <div className="flex items-center gap-2">
                            {value}
                            {row.highlight && isLowest ? (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary/20 text-primary">
                                Best
                              </span>
                            ) : null}
                            {row.label === 'Terms Score' && isBestTerms ? (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600">
                                Best
                              </span>
                            ) : null}
                            {isAlerted ? (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-destructive/20 text-destructive">
                                ⚠️ Risk
                              </span>
                            ) : null}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Risk Assessment Section */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Risk Assessment</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {extractedQuotes.map((quote: any) => {
              const risks = getRisks(quote)
              const riskScore = Math.min(risks.length * 20, 100)

              return (
                <div key={quote.id} className="pb-3 border-b border-border last:border-b-0">
                  <div className="flex items-start justify-between mb-2">
                    <p className="font-medium text-foreground">{getVendorName(quote)}</p>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                      {riskScore}% Risk
                    </span>
                  </div>

                  {risks.length > 0 ? (
                    <ul className="text-xs text-destructive space-y-1 ml-2">
                      {risks.map((risk, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="text-lg leading-none">⚠️</span>
                          <span>{risk}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-600">No risks identified</p>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
