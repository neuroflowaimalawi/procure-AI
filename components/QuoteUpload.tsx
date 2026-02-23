'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabaseClient'
import { ensureWorkspace } from '@/lib/ensureWorkspace'

interface QuoteUploadProps {
  dealId: string
  onUploaded?: () => void
}

export function QuoteUpload({ dealId, onUploaded }: QuoteUploadProps) {
  const [uploadMethod, setUploadMethod] = useState<'pdf' | 'email'>('pdf')
  const [emailContent, setEmailContent] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const [file, setFile] = useState<File | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState<string>('')

  const [autoExtract, setAutoExtract] = useState(true)

  const resetPdf = () => {
    setFile(null)
    setUploadedFileName('')
    const input = document.getElementById('pdf-upload') as HTMLInputElement | null
    if (input) input.value = ''
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setUploadedFileName(f.name)
  }

  async function callExtract(quoteId: string) {
    const tryCall = async (body: any) => {
      return fetch('/api/quotes/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    }

    let res = await tryCall({ quoteId })
    if (!res.ok) res = await tryCall({ quote_id: quoteId })
    if (!res.ok) res = await tryCall({ quote_id: quoteId, quoteId }) // last attempt

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(text || 'Extraction failed')
    }

    // consume body if JSON
    await res.json().catch(() => null)
  }

  const uploadPdfAndCreateQuote = async () => {
    if (!file) {
      alert('Please choose a PDF file first')
      return
    }

    setIsLoading(true)
    try {
      const workspaceId = await ensureWorkspace()

      const { data: sessionData, error: sessErr } = await supabase.auth.getSession()
      if (sessErr) throw sessErr

      const session = sessionData.session
      if (!session?.user) throw new Error('Auth session missing! Please login again.')
      const user = session.user
      if (!user) throw new Error('Not authenticated')

      const { data: quoteRow, error: insertErr } = await supabase
  .from('quotes')
  .insert({
    workspace_id: workspaceId,
    deal_id: dealId,
    source_type: 'pdf',
    vendor_name: null,
    total_price: null,
    currency: 'USD',
    raw_text: null,
    extracted_json: null,
    file_path: null,
  })
  .select('id')
  .maybeSingle()

if (insertErr) throw insertErr
if (!quoteRow?.id) {
  throw new Error(
    "Quote inserted but id not returned. This means SELECT on quotes is blocked by RLS."
  )
}
const quoteId = quoteRow.id

      // 2) Upload file to Supabase Storage
      const bucket = 'quotes'
      const safeName = file.name.replace(/\s+/g, '-')
      const filePath = `${user.id}/${dealId}/${quoteId}-${Date.now()}-${safeName}`

      const { error: uploadErr } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          contentType: 'application/pdf',
          upsert: false,
        })

      if (uploadErr) throw uploadErr

      // 3) Update quote row with file_path
      const { error: updateErr } = await supabase
        .from('quotes')
        .update({ workspace_id: workspaceId, file_path: filePath })
        .eq('id', quoteId)

      if (updateErr) throw updateErr

      // 4) Optional: extract immediately
      if (autoExtract) {
        await callExtract(quoteId)
      }

      resetPdf()
      onUploaded?.()
    } catch (err: any) {
      console.error(err)
      alert(err?.message ?? 'Upload failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailPaste = async () => {
    if (!emailContent.trim()) {
      alert('Please paste email content')
      return
    }

    setIsLoading(true)
    try {
      const workspaceId = await ensureWorkspace()

      // 1) Create quote row with raw_text
      const { data: quoteRow, error: insertErr } = await supabase
        .from('quotes')
        .insert({
          workspace_id: workspaceId,
          deal_id: dealId,
          source_type: 'email_paste',
          raw_text: emailContent.trim(),
          extracted_json: null,
          vendor_name: null,
          total_price: null,
          currency: 'USD',
          file_path: null,
        })
        .select('id')
        .maybeSingle()

      if (insertErr) throw insertErr
      if (!quoteRow?.id) {
        throw new Error(
          "Quote created but ID wasn't returned. This usually means your RLS is blocking SELECT on quotes."
        )
      }
      const quoteId = quoteRow.id as string

      // 2) Extract
      await callExtract(quoteId)

      setEmailContent('')
      onUploaded?.()
    } catch (err: any) {
      console.error(err)
      alert(err?.message ?? 'Failed to add quote from email')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">Add Quote</CardTitle>
      </CardHeader>

      <CardContent>
        {/* Upload Method Tabs */}
        <div className="flex gap-2 mb-6 border-b border-border">
          <button
            onClick={() => setUploadMethod('pdf')}
            className={`pb-3 px-4 font-medium text-sm transition-colors ${
              uploadMethod === 'pdf'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            type="button"
          >
            Upload PDF
          </button>
          <button
            onClick={() => setUploadMethod('email')}
            className={`pb-3 px-4 font-medium text-sm transition-colors ${
              uploadMethod === 'email'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            type="button"
          >
            Paste Email
          </button>
        </div>

        {/* PDF Upload Section */}
        {uploadMethod === 'pdf' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={autoExtract}
                  onChange={(e) => setAutoExtract(e.target.checked)}
                />
                Auto-extract after upload
              </label>

              {uploadedFileName ? (
                <span className="text-xs text-primary">Selected: {uploadedFileName}</span>
              ) : (
                <span className="text-xs text-muted-foreground">No file selected</span>
              )}
            </div>

            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition">
              <div className="text-4xl mb-3">📄</div>
              <p className="text-sm font-medium text-foreground mb-2">
                Drop PDF here or click to browse
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                Supported formats: PDF (max 10MB)
              </p>

              <input
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
                id="pdf-upload"
              />
              <label htmlFor="pdf-upload">
                <Button type="button" variant="outline" size="sm" className="cursor-pointer" asChild>
                  <span>Choose File</span>
                </Button>
              </label>
            </div>

            <Button
              onClick={uploadPdfAndCreateQuote}
              disabled={isLoading || !file}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
            >
              {isLoading ? 'Uploading…' : autoExtract ? 'Upload & Extract' : 'Upload Quote'}
            </Button>
          </div>
        )}

        {/* Email Paste Section */}
        {uploadMethod === 'email' && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground block mb-2">
                Paste Email Content
              </label>
              <textarea
                value={emailContent}
                onChange={(e) => setEmailContent(e.target.value)}
                placeholder="Paste the vendor's email or quote content here..."
                className="w-full h-48 p-3 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-muted-foreground mt-2">
                We'll extract vendor info, pricing, and terms automatically
              </p>
            </div>

            <Button
              onClick={handleEmailPaste}
              disabled={!emailContent.trim() || isLoading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
            >
              {isLoading ? 'Extracting…' : 'Extract & Add Quote'}
            </Button>
          </div>
        )}

        {/* Info Message */}
        <div className="mt-6 p-3 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-xs text-foreground">
            <strong>Week 1 goal:</strong> Upload → Extract → Compare. Use “Auto-extract” to speed this up.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}