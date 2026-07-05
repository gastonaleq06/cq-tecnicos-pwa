'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import AppHeader from '@/components/AppHeader'
import FirmaCanvas from '@/components/FirmaCanvas'

function formatFecha(fecha) {
  if (!fecha) return '—'
  return new Date(fecha + 'T12:00:00').toLocaleDateString('es-AR')
}

function fechaHoyArgentina() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })
}

function timestampArgentina() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })
}

export default function NuevoReportePage() {
  const { id } = useParams()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [obra, setObra] = useState(null)
  const [idEmpleado, setIdEmpleado] = useState(null)

  const [descripcion, setDescripcion] = useState('')
  const [materiales, setMateriales] = useState('')

  const [firmando, setFirmando] = useState(false)
  const [nombreFirmante, setNombreFirmante] = useState('')
  const [firmaState, setFirmaState] = useState('idle')
  const [firmaError, setFirmaError] = useState(null)
  const firmaRef = useRef(null)

  const fetchDatos = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [{ data: obraData, error: obraError }, { data: userData, error: userError }] = await Promise.all([
        supabase.from('obras').select('id, nombre_obra, estado').eq('id', id).single(),
        supabase.auth.getUser(),
      ])

      if (obraError) throw obraError
      if (userError) throw userError

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('empleado_id')
        .eq('id', userData.user.id)
        .single()

      if (profileError) throw profileError

      setObra(obraData)
      setIdEmpleado(profileData.empleado_id)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (id) queueMicrotask(() => fetchDatos())
  }, [id, fetchDatos])

  async function handleConfirmarFirma() {
    setFirmaError(null)

    if (!descripcion.trim()) {
      setFirmaError('Completá la descripción antes de firmar.')
      return
    }
    if (!nombreFirmante.trim()) {
      setFirmaError('Ingresá el nombre de quien firma.')
      return
    }
    if (firmaRef.current?.isEmpty()) {
      setFirmaError('La firma está vacía.')
      return
    }

    setFirmaState('uploading')
    try {
      const blob = await firmaRef.current.toBlob()
      const path = `${id}-${Date.now()}.png`

      const { error: uploadError } = await supabase.storage
        .from('firmas')
        .upload(path, blob, { contentType: 'image/png', upsert: false })

      if (uploadError) throw uploadError

      setFirmaState('saving')

      const { error: insertError } = await supabase.from('reportes_diarios').insert({
        id_obra: id,
        id_empleado: idEmpleado,
        descripcion_trabajo: descripcion,
        materiales_usados: materiales,
        firma_url: path,
        firmado_por: nombreFirmante.trim(),
        firmado_en: timestampArgentina(),
        firmada: true,
      })

      if (insertError) {
        if (insertError.code === '23514' || insertError.message?.includes('chk_reporte_firma_completa')) {
          throw new Error('Completá la descripción antes de firmar.')
        }
        if (insertError.code === '42501' || insertError.message?.toLowerCase().includes('row-level security')) {
          throw new Error('No tenés permiso para reportar sobre esta obra.')
        }
        throw insertError
      }

      router.push('/')
    } catch (err) {
      setFirmaState('error')
      setFirmaError(err.message)
    }
  }

  function handleCancelarFirma() {
    setFirmando(false)
    setFirmaError(null)
    setFirmaState('idle')
    setNombreFirmante('')
    firmaRef.current?.clear()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen pb-8">
        <AppHeader title="Nuevo reporte" onBack={() => router.push('/')} />
        <main className="p-4">
          <div className="bg-red-50 border border-red-300 text-red-600 rounded-lg p-4">
            <p className="font-semibold">Error al cargar la obra</p>
            <p className="text-sm mt-1">{error}</p>
            <button onClick={fetchDatos} className="mt-3 text-sm font-medium text-red-700 underline">
              Reintentar
            </button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-8">
      <AppHeader title={obra?.nombre_obra ?? 'Nuevo reporte'} onBack={() => router.push('/')} />

      <main className="p-4 space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-gray-500 text-sm">Fecha: {formatFecha(fechaHoyArgentina())}</p>
          {obra?.estado && <p className="text-gray-500 text-sm mt-0.5">Estado: {obra.estado}</p>}
        </div>

        <section className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Descripción del trabajo</label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={4}
              placeholder="Describí el trabajo realizado..."
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Materiales utilizados</label>
            <textarea
              value={materiales}
              onChange={(e) => setMateriales(e.target.value)}
              rows={4}
              placeholder="Ej: 3m cañería 1/2, 1kg gas R410a, 2 soportes... (opcional)"
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
            />
          </div>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {!firmando ? (
            <button
              onClick={() => setFirmando(true)}
              className="w-full border border-primary text-primary font-semibold py-3 rounded-lg active:bg-primary-50 transition-colors"
            >
              Firmar conformidad
            </button>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Nombre de quien firma</label>
                <input
                  type="text"
                  value={nombreFirmante}
                  onChange={(e) => setNombreFirmante(e.target.value)}
                  placeholder="Nombre y apellido"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Firma</label>
                <FirmaCanvas ref={firmaRef} />
                <button
                  onClick={() => firmaRef.current?.clear()}
                  className="mt-2 text-sm text-gray-500 underline"
                >
                  Borrar firma
                </button>
              </div>

              {firmaError && (
                <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2.5 text-sm">
                  {firmaError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleCancelarFirma}
                  disabled={firmaState === 'uploading' || firmaState === 'saving'}
                  className="flex-1 border border-gray-300 text-gray-600 font-semibold py-3 rounded-lg disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmarFirma}
                  disabled={firmaState === 'uploading' || firmaState === 'saving'}
                  className="flex-1 bg-primary active:bg-primary-600 disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  {firmaState === 'uploading' && 'Subiendo firma...'}
                  {firmaState === 'saving' && 'Guardando...'}
                  {(firmaState === 'idle' || firmaState === 'error') && 'Confirmar firma'}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
