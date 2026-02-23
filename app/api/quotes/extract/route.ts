// app/api/quotes/extract/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import path from "path";
import os from "os";
import { promises as fs } from "fs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

// ✅ IMPORTANT: service role for server routes (bypasses RLS)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // ✅ NOT public
  {
    auth: { persistSession: false },
  }
);

function jsonResponse(data: any, status = 200) {
  return NextResponse.json(data, { status });
}

async function extractTextFromSupabasePDF(filePathInBucket: string): Promise<string> {
  const { data: fileData, error: dlErr } = await supabase.storage
    .from("quotes")
    .download(filePathInBucket);

  if (dlErr) throw new Error(dlErr.message);

  const arrayBuffer = await fileData.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const tmpDir = os.tmpdir();
  const tmpPath = path.join(
    tmpDir,
    `procureai-${Date.now()}-${Math.random().toString(16).slice(2)}.pdf`
  );

  await fs.writeFile(tmpPath, buffer);

  try {
    const loader = new PDFLoader(tmpPath);
    const pages = await loader.load();

    const fullText = pages
      .map((p) => (p.pageContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n\n");

    return fullText.trim();
  } finally {
    try {
      await fs.unlink(tmpPath);
    } catch {}
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // ✅ accept multiple payload shapes (your client tries different keys)
    const quoteId =
      (body?.quote_id as string) ||
      (body?.quoteId as string) ||
      (body?.id as string);

    if (!quoteId) return jsonResponse({ ok: false, error: "quote_id is required" }, 400);

    // 1) Load quote row (use maybeSingle to avoid coercion errors)
    const { data: quote, error: qErr } = await supabase
      .from("quotes")
      .select("*")
      .eq("id", quoteId)
      .maybeSingle();

    if (qErr) return jsonResponse({ ok: false, error: qErr.message }, 500);
    if (!quote) return jsonResponse({ ok: false, error: "Quote not found" }, 404);

    // 2) Get raw text
    let rawText: string | null = quote.raw_text ?? null;

    if (!rawText && quote.source_type === "pdf") {
      if (!quote.file_path) {
        return jsonResponse({ ok: false, error: "Missing file_path for PDF quote" }, 400);
      }

      rawText = await extractTextFromSupabasePDF(quote.file_path);

      if (!rawText || rawText.length < 30) {
        return jsonResponse(
          {
            ok: false,
            error:
              "Could not extract text from this PDF (it may be scanned). Try pasting the email text instead.",
          },
          422
        );
      }
    }

    if (!rawText) {
      return jsonResponse({ ok: false, error: "No raw_text available to extract from" }, 400);
    }

    // 3) OpenAI extraction (strict JSON)
    const schemaHint = {
      vendor_name: "",
      currency: "USD",
      total_price: 0,
      billing_term: "monthly|annual|one_time|unknown",
      line_items: [{ name: "", qty: 0, unit_price: 0, total: 0, notes: "" }],
      contract_term: "monthly|annual|12_months|24_months|unknown",
      renewal_clause: { has_auto_renew: false, details: "" },
      cancellation_notice_days: 0,
      hidden_fees: { has_hidden_fees: false, details: "" },
      payment_terms: "",
      key_risks: [],
      confidence_notes: "",
    };

    const prompt = `
Return ONLY valid JSON matching this shape (no markdown, no extra text):
${JSON.stringify(schemaHint, null, 2)}

Rules:
- If unknown, use "unknown" or 0 and explain in confidence_notes.
- key_risks: short tags like "auto-renew", "hidden fees", "long notice", "early termination fee", "price increase clause".
- total_price is overall total unless clearly monthly.

Quote text:
"""${rawText.slice(0, 12000)}"""
`.trim();

    const res = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "You extract structured data. Output JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0,
    });

    const content = res.choices?.[0]?.message?.content ?? "";
    let extracted: any;

    try {
      extracted = JSON.parse(content);
    } catch {
      return jsonResponse({ ok: false, error: "Model did not return valid JSON", raw: content }, 500);
    }

    // 4) Save back to DB
    const { data: updated, error: upErr } = await supabase
      .from("quotes")
      .update({
        raw_text: rawText,
        extracted_json: extracted,
        vendor_name: extracted.vendor_name ?? null,
        total_price: typeof extracted.total_price === "number" ? extracted.total_price : null,
        currency: extracted.currency ?? null,
      })
      .eq("id", quoteId)
      .select("*")
      .maybeSingle();

    if (upErr) return jsonResponse({ ok: false, error: upErr.message }, 500);
    if (!updated) return jsonResponse({ ok: false, error: "Update succeeded but no row returned" }, 500);

    return jsonResponse({ ok: true, quote: updated });
  } catch (err: any) {
    console.error(err);
    return jsonResponse({ ok: false, error: err?.message ?? "Unknown error" }, 500);
  }
}