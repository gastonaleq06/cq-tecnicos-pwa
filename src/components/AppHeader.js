'use client'

import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function AppHeader({ title, onBack }) {
  const router = useRouter()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Volver"
          className="text-gray-500 active:text-gray-800 -ml-1 p-1 text-lg"
        >
          ←
        </button>
      )}
      <h1 className="flex-1 text-lg font-bold text-gray-900 truncate">{title}</h1>
      <button
        onClick={handleLogout}
        className="text-gray-400 active:text-red-600 text-sm font-medium p-1"
      >
        Salir
      </button>
    </header>
  )
}
