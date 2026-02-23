'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navigation } from '@/components/Navigation'
import { supabase } from '@/lib/supabaseClient'
import { ensureWorkspace } from '@/lib/ensureWorkspace'

type FormState = {
  title: string
  description: string
  primaryVendor: string
  baselinePrice: string
  targetSavingsPercent: string
}

const STATUS_DEFAULT = 'Draft'

function toNumberOrNull(v: string) {
  const s = (v ?? '').trim()
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff',
  borderRadius: 6,
  border: '1px solid #e5e7eb',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 4,
  border: '1px solid #e5e7eb',
  background: '#fff',
  color: '#111827',
  fontSize: 12,
  fontFamily: "'DM Sans','Segoe UI',sans-serif",
  outline: 'none',
  transition: 'border-color 0.15s, box-shadow 0.15s',
  boxSizing: 'border-box' as const,
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 9,
  fontWeight: 700,
  color: '#9ca3af',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  marginBottom: 6,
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

export default function NewDealPage() {
  const router = useRouter()
  const [formData, setFormData] = useState<FormState>({
    title: '',
    description: '',
    primaryVendor: '',
    baselinePrice: '',
    targetSavingsPercent: '',
  })

  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [focusedField, setFocusedField] = useState<string | null>(null)

  // Require login
  useEffect(() => {
    const check = async () => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) router.push('/login')
    }
    check()
  }, [router])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)

    try {
      const { data: sess, error: sessErr } = await supabase.auth.getSession()
      if (sessErr) throw sessErr

      const user = sess.session?.user
      if (!user) {
        router.push('/login')
        return
      }

      // ✅ Create/get workspace the correct way
      const workspaceId = await ensureWorkspace()

      const payload = {
        workspace_id: workspaceId,
        created_by: user.id,
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        primary_vendor: formData.primaryVendor.trim() || null,
        baseline_price: toNumberOrNull(formData.baselinePrice),
        target_savings_percent: toNumberOrNull(formData.targetSavingsPercent),
        status: STATUS_DEFAULT,
      }

      const { data, error } = await supabase
        .from('deals')
        .insert(payload)
        .select('id')
        .single()

      if (error) throw error

      router.push(`/deals/${data.id}`)
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err?.message ?? 'Failed to create deal')
    } finally {
      setSaving(false)
    }
  }

  // focused input ring helper
  const focused = (name: string): React.CSSProperties =>
    focusedField === name
      ? { ...inputStyle, borderColor: '#8b5cf6', boxShadow: '0 0 0 3px rgba(139,92,246,0.1)' }
      : inputStyle

  return (
    <>
      <Navigation />
      <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: "'DM Sans','Segoe UI',sans-serif", color: '#111827', position: 'relative' }}>
        <BgDecor />

        <main style={{ position: 'relative', zIndex: 1, maxWidth: 560, margin: '0 auto', padding: '24px 20px 80px' }}>

          {/* ── Back + title ── */}
          <div style={{ marginBottom: 20 }}>
            <button
              onClick={() => router.back()}
              type="button"
              style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 14, padding: 0 }}
            >
              <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h1 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 3px', letterSpacing: '-0.01em' }}>Create New Deal</h1>
            <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>
              Create a deal, then upload quotes → extract → compare.
            </p>
          </div>

          {/* ── Error banner ── */}
          {errorMsg && (
            <div style={{ ...card, padding: '10px 16px', marginBottom: 14, background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.2)', fontSize: 11, color: '#dc2626' }}>
              {errorMsg}
            </div>
          )}

          {/* ── Form card ── */}
          <div style={{ ...card, padding: '20px 22px' }}>
            <div style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 3, height: 14, borderRadius: 2, background: 'linear-gradient(180deg,#8b5cf6,#6366f1)' }} />
              Deal Details
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Title */}
              <div>
                <label style={labelStyle} htmlFor="title">Deal Title <span style={{ color: '#8b5cf6' }}>*</span></label>
                <input
                  id="title"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  onFocus={() => setFocusedField('title')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="e.g., Cloud Infrastructure Renewal"
                  style={focused('title')}
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label style={labelStyle} htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  onFocus={() => setFocusedField('description')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Scope, renewal date, requirements..."
                  rows={3}
                  style={{
                    ...focused('description'),
                    resize: 'vertical',
                    lineHeight: 1.6,
                  }}
                />
              </div>

              {/* Primary vendor */}
              <div>
                <label style={labelStyle} htmlFor="primaryVendor">Primary Vendor</label>
                <input
                  id="primaryVendor"
                  type="text"
                  name="primaryVendor"
                  value={formData.primaryVendor}
                  onChange={handleChange}
                  onFocus={() => setFocusedField('primaryVendor')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="e.g., AWS"
                  style={focused('primaryVendor')}
                />
              </div>

              {/* Baseline + Target in a row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle} htmlFor="baselinePrice">Baseline Price</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#9ca3af', pointerEvents: 'none' }}>$</span>
                    <input
                      id="baselinePrice"
                      type="number"
                      name="baselinePrice"
                      value={formData.baselinePrice}
                      onChange={handleChange}
                      onFocus={() => setFocusedField('baselinePrice')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="0.00"
                      style={{ ...focused('baselinePrice'), paddingLeft: 22 }}
                      step="0.01"
                      min="0"
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle} htmlFor="targetSavingsPercent">Target Savings</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="targetSavingsPercent"
                      type="number"
                      name="targetSavingsPercent"
                      value={formData.targetSavingsPercent}
                      onChange={handleChange}
                      onFocus={() => setFocusedField('targetSavingsPercent')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="e.g., 15"
                      style={{ ...focused('targetSavingsPercent'), paddingRight: 26 }}
                      step="0.1"
                      min="0"
                      max="100"
                    />
                    <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#9ca3af', pointerEvents: 'none' }}>%</span>
                  </div>
                </div>
              </div>

              {/* Status pill (read-only) */}
              <div style={{ padding: '10px 14px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 9, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Initial Status</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#8b5cf6' }}>{STATUS_DEFAULT}</span>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => router.back()}
                  style={{ flex: 1, padding: '10px', borderRadius: 4, border: '1px solid #e5e7eb', background: '#fff', color: '#6b7280', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, padding: '10px', borderRadius: 4, border: 'none', cursor: saving ? 'wait' : 'pointer', fontSize: 11, fontWeight: 700, background: saving ? '#f3f4f6' : 'linear-gradient(135deg,#8b5cf6,#6366f1)', color: saving ? '#9ca3af' : '#fff', boxShadow: saving ? 'none' : '0 3px 10px rgba(139,92,246,0.28)', transition: 'all 0.18s' }}
                >
                  {saving ? 'Creating…' : 'Create Deal →'}
                </button>
              </div>

            </form>
          </div>
        </main>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: #d1d5db; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.4; }
        button:not(:disabled):hover { opacity: 0.82; }
      `}</style>
    </>
  )
}