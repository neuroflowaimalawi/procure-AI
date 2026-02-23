// app/api/negotiation-email/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

// ✅ service role for server routes (bypasses RLS)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const dealId = (body?.deal_id as string) || (body?.dealId as string);
    const quoteId = (body?.quote_id as string) || (body?.quoteId as string);
    const notes = (body?.notes as string | undefined) ?? "";

    if (!dealId || !quoteId) {
      return jsonResponse({ ok: false, error: "deal_id and quote_id are required" }, 400);
    }

    // ✅ use maybeSingle to avoid coercion explosions
    const { data: deal, error: dErr } = await supabase
      .from("deals")
      .select("*")
      .eq("id", dealId)
      .maybeSingle();

    if (dErr) return jsonResponse({ ok: false, error: dErr.message }, 500);
    if (!deal) return jsonResponse({ ok: false, error: "Deal not found" }, 404);

    const { data: quote, error: qErr } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quoteId)
      .maybeSingle();

    if (qErr) return jsonResponse({ ok: false, error: qErr.message }, 500);
    if (!quote) return jsonResponse({ ok: false, error: "Quote not found" }, 404);

    const extracted = quote.extracted_json;
    if (!extracted) {
      return jsonResponse(
        { ok: false, error: "Quote has no extracted data yet. Run Extract first." },
        400
      );
    }

    const vendorName = quote.vendor_name || extracted.vendor_name || "Vendor";
    const currency = quote.currency || extracted.currency || "USD";

    const totalPrice =
      quote.total_price ??
      extracted.total_price ??
      null;

    const cancellationDays = extracted.cancellation_notice_days ?? null;
    const autoRenew = extracted.renewal_clause?.has_auto_renew ?? false;
    const autoRenewDetails = extracted.renewal_clause?.details ?? "";

    const hiddenFees = extracted.hidden_fees?.has_hidden_fees ?? false;
    const hiddenFeesDetails = extracted.hidden_fees?.details ?? "";

    const contractTerm = extracted.contract_term ?? "unknown";

    const keyRisks: string[] = Array.isArray(extracted.key_risks)
      ? extracted.key_risks.map((r: any) => String(r))
      : [];

    const lineItems = Array.isArray(extracted.line_items) ? extracted.line_items : [];

    const dealName = deal.title ?? deal.name ?? "Procurement Deal";
    const targetSavings =
      deal.target_savings_percentage ??
      deal.target_savings_percent ??
      deal.targetSavingsPercentage ??
      null;

    const baselinePrice = deal.baseline_price ?? deal.baselinePrice ?? null;

    const prompt = `
Write a strong but professional procurement negotiation email.

You are emailing: ${vendorName}
Deal: ${dealName}

Quote facts (use these explicitly):
- Currency: ${currency}
- Total price: ${totalPrice ?? "unknown"}
- Contract term: ${contractTerm}
- Auto-renew: ${autoRenew ? "Yes" : "No"} ${autoRenewDetails ? `(details: ${autoRenewDetails})` : ""}
- Cancellation notice: ${cancellationDays ?? "unknown"} days
- Hidden fees: ${hiddenFees ? "Yes" : "No"} ${hiddenFeesDetails ? `(details: ${hiddenFeesDetails})` : ""}
- Key risks: ${keyRisks.length ? keyRisks.join(", ") : "none found"}
- Line items: ${lineItems.length ? JSON.stringify(lineItems).slice(0, 1200) : "none"}

Our goals:
- Reduce price (aim for ${targetSavings ?? "meaningful"}% savings)
- Improve terms: remove auto-renew OR change to manual renewal, reduce cancellation notice, remove hidden fees/penalties
- Ask for a revised quote / redline

If baseline price is provided, use it as leverage:
Baseline (current) price: ${baselinePrice ?? "unknown"}

Requirements:
- Output must be plain text email
- Include a clear subject line
- Use bullets for asks
- Keep it concise (under ~220 words)
- Make it easy for vendor to respond with an updated quote
- End with a call scheduling request
${notes ? `\nExtra notes from user (incorporate): ${notes}\n` : ""}
`.trim();

    const res = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      temperature: 0.2,
      messages: [
        { role: "system", content: "You write procurement negotiation emails. Be direct, polite, and specific." },
        { role: "user", content: prompt },
      ],
    });

    const email = res.choices?.[0]?.message?.content?.trim() ?? "";
    if (!email) return jsonResponse({ ok: false, error: "No email generated" }, 500);

    return jsonResponse({ ok: true, email });
  } catch (err: any) {
    console.error(err);
    return jsonResponse({ ok: false, error: err?.message ?? "Unknown error" }, 500);
  }
}