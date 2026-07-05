'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import AppHeader from '@/components/AppHeader'

function colorEstado(estado) {
  switch (estado) {
    case 'En Curso':   return 'bg-emerald-100 text-emerald-700 border border-emerald-300'
    case 'Finalizada': return 'bg-sky-100 text-sky-700 border border-sky-300'
    case 'Pausada':    return 'bg-amber-100 text-amber-700 border border-amber-300'
    default:           return 'bg-gray-100 text-gray-700 border border-gray-300'
  }
}

function ObraCard({ obra, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-xl border border-gray-200 p-4 active:bg-gray-50 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-gray-900">{obra.nombre_obra ?? 'Obra sin nombre'}</p>
        {obra.estado && (
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${colorEstado(obra.estado)}`}>
            {obra.estado}
          </span>
        )}
      </div>
    </button>
  )
}

export default function MisObrasPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [obras, setObras] = useState([])
  const [busqueda, setBusqueda] = useState('')

  const fetchObras = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('asignacion_obras')
        .select('id, obras(id, nombre_obra, estado)')
        .order('id', { ascending: false })

      if (error) throw error

      const vistas = new Set()
      const lista = []
      for (const asignacion of data || []) {
        const obra = asignacion.obras
        if (!obra || vistas.has(obra.id)) continue
        vistas.add(obra.id)
        lista.push(obra)
      }
      setObras(lista)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    queueMicrotask(() => fetchObras())
  }, [fetchObras])

  const obrasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return obras
    return obras.filter((obra) => obra.nombre_obra?.toLowerCase().includes(q))
  }, [obras, busqueda])

  return (
    <div className="min-h-screen pb-8">
      <AppHeader title="Mis Obras" />

      <main className="p-4">
        {loading && (
          <div className="text-center py-16 text-gray-500">
            <div className="inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
            <p>Cargando tus obras...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-4">
            <p className="font-semibold">Error al cargar tus obras</p>
            <p className="text-sm mt-1">{error}</p>
            <button
              onClick={fetchObras}
              className="mt-3 text-sm font-medium text-red-700 underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="mb-4">
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar obra..."
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
              />
            </div>

            {obrasFiltradas.length === 0 ? (
              <p className="text-gray-400 text-sm">
                {obras.length === 0 ? 'No tenés obras asignadas.' : 'No se encontraron obras.'}
              </p>
            ) : (
              <div className="space-y-3">
                {obrasFiltradas.map((obra) => (
                  <ObraCard key={obra.id} obra={obra} onClick={() => router.push(`/obras/${obra.id}/reporte`)} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
