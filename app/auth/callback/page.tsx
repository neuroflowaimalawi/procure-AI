'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function CallbackPage() {
  const router = useRouter()

  useEffect(() => {
    const finish = async () => {
      await supabase.auth.getSession()
      router.push('/deals')
    }
    finish()
  }, [router])

  return <div className="p-10 text-center">Logging you in...</div>
}