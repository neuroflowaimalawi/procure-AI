import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  // IMPORTANT: server-side key (service role) must be in env
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

function computeStatus({
  extractedCount,
  negotiationGenerated,
  finalPrice,
}: {
  extractedCount: number
  negotiationGenerated: boolean
  finalPrice: number | null
}) {
  if (finalPrice && finalPrice > 0) return 'Won'
  if (negotiationGenerated) return 'Negotiating'
  if (extractedCount >= 2) return 'Comparing'
  return 'Draft'
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const dealId = body.dealId as string
    if (!dealId) return NextResponse.json({ error: 'Missing dealId' }, { status: 400 })

    // Count extracted quotes
    const { data: quotes, error: qErr } = await supabaseAdmin
      .from('quotes')
      .select('id,extracted_json')
      .eq('deal_id', dealId)

    if (qErr) throw qErr

    const extractedCount = (quotes ?? []).filter((q: any) => !!q.extracted_json).length

    // Read deal fields
    const { data: deal, error: dErr } = await supabaseAdmin
      .from('deals')
      .select('id,negotiation_generated,final_price,status')
      .eq('id', dealId)
      .single()

    if (dErr) throw dErr

    const nextStatus = computeStatus({
      extractedCount,
      negotiationGenerated: !!deal?.negotiation_generated,
      finalPrice: deal?.final_price ?? null,
    })

    if (deal?.status !== nextStatus) {
      const { error: uErr } = await supabaseAdmin
        .from('deals')
        .update({ status: nextStatus })
        .eq('id', dealId)

      if (uErr) throw uErr
    }

    return NextResponse.json({
      ok: true,
      dealId,
      extractedCount,
      status: nextStatus,
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err?.message ?? 'Failed' }, { status: 500 })
  }
}