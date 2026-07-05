'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import SignaturePad from 'signature_pad'

const FirmaCanvas = forwardRef(function FirmaCanvas(_props, ref) {
  const canvasRef = useRef(null)
  const padRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const pad = new SignaturePad(canvas, {
      minWidth: 1,
      maxWidth: 2.5,
      penColor: '#111827',
      backgroundColor: 'rgb(255, 255, 255)',
    })
    padRef.current = pad

    function resize() {
      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      canvas.width = canvas.offsetWidth * ratio
      canvas.height = canvas.offsetHeight * ratio
      canvas.getContext('2d').scale(ratio, ratio)
      pad.clear()
    }

    resize()
    window.addEventListener('resize', resize)

    return () => {
      window.removeEventListener('resize', resize)
      pad.off()
    }
  }, [])

  useImperativeHandle(ref, () => ({
    isEmpty() {
      return padRef.current?.isEmpty() ?? true
    },
    clear() {
      padRef.current?.clear()
    },
    toBlob() {
      return new Promise((resolve) => {
        canvasRef.current.toBlob((blob) => resolve(blob), 'image/png')
      })
    },
  }))

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-48 bg-white rounded-lg border border-gray-300 touch-none"
    />
  )
})

export default FirmaCanvas
