import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react'

export type PaintCanvasHandle = {
  undo: () => void
  redo: () => void
  clear: () => void
  exportImage: (fileName?: string) => void
}

export type PaintCanvasProps = {
  width: number
  height: number
  brushColor: string
  brushSize: number
  isEraser: boolean
  onHistoryChange?: (info: { canUndo: boolean; canRedo: boolean }) => void
}

const getDevicePixelRatio = () => (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)

export const PaintCanvas = forwardRef<PaintCanvasHandle, PaintCanvasProps>(
  ({ width, height, brushColor, brushSize, isEraser, onHistoryChange }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
    const [dpr, setDpr] = useState<number>(getDevicePixelRatio())

    const isDrawingRef = useRef<boolean>(false)
    const lastPointRef = useRef<{ x: number; y: number } | null>(null)

    const undoStackRef = useRef<ImageData[]>([])
    const redoStackRef = useRef<ImageData[]>([])

    const notifyHistory = () => {
      onHistoryChange?.({
        canUndo: undoStackRef.current.length > 1, // first item is initial state
        canRedo: redoStackRef.current.length > 0,
      })
    }

    const setupCanvas = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const context = canvas.getContext('2d')
      if (!context) return

      // Update DPR and size
      const nextDpr = getDevicePixelRatio()
      setDpr(nextDpr)
      canvas.width = Math.max(1, Math.floor(width * nextDpr))
      canvas.height = Math.max(1, Math.floor(height * nextDpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      context.setTransform(1, 0, 0, 1, 0, 0) // reset transform before scaling
      context.scale(nextDpr, nextDpr)
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.imageSmoothingEnabled = true

      ctxRef.current = context
    }

    const saveSnapshot = () => {
      const ctx = ctxRef.current
      const canvas = canvasRef.current
      if (!ctx || !canvas) return
      // Save the full resolution image data (no need to consider scale here)
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height)
      undoStackRef.current.push(snapshot)
      // Limit history to prevent unbounded memory
      if (undoStackRef.current.length > 100) {
        undoStackRef.current.shift()
      }
      // Clear redo after a new action
      redoStackRef.current = []
      notifyHistory()
    }

    const restoreSnapshot = (imageData: ImageData | null) => {
      const ctx = ctxRef.current
      const canvas = canvasRef.current
      if (!ctx || !canvas) return
      // Reset to identity to write raw pixel data, then re-apply DPR transform
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (imageData) {
        ctx.putImageData(imageData, 0, 0)
      }
      // Apply hi-dpi scale as absolute transform
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const beginStroke = (x: number, y: number) => {
      const ctx = ctxRef.current
      if (!ctx) return
      isDrawingRef.current = true
      lastPointRef.current = { x, y }
      ctx.beginPath()
      ctx.moveTo(x, y)
    }

    const continueStroke = (x: number, y: number) => {
      const ctx = ctxRef.current
      if (!ctx || !isDrawingRef.current || !lastPointRef.current) return

      ctx.lineWidth = brushSize
      if (isEraser) {
        ctx.globalCompositeOperation = 'destination-out'
        ctx.strokeStyle = 'rgba(0,0,0,1)'
      } else {
        ctx.globalCompositeOperation = 'source-over'
        ctx.strokeStyle = brushColor
      }

      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x, y)
      lastPointRef.current = { x, y }
    }

    const endStroke = () => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      lastPointRef.current = null
      saveSnapshot()
    }

    // Mouse handlers
    const getRelativeCoords = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current!
      const rect = canvas.getBoundingClientRect()
      // Because we scaled the context by DPR, we should use CSS pixel coordinates
      const x = clientX - rect.left
      const y = clientY - rect.top
      return { x, y }
    }

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const { x, y } = getRelativeCoords(e.clientX, e.clientY)
      beginStroke(x, y)
    }

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current) return
      const { x, y } = getRelativeCoords(e.clientX, e.clientY)
      continueStroke(x, y)
    }

    const handleMouseUp = () => endStroke()
    const handleMouseLeave = () => endStroke()

    // Touch handlers
    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const touch = e.touches[0]
      if (!touch) return
      const { x, y } = getRelativeCoords(touch.clientX, touch.clientY)
      beginStroke(x, y)
    }

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const touch = e.touches[0]
      if (!touch) return
      const { x, y } = getRelativeCoords(touch.clientX, touch.clientY)
      continueStroke(x, y)
    }

    const handleTouchEnd = () => endStroke()

    // Resize handling for DPR change or prop size change
    useEffect(() => {
      setupCanvas()
      const ctx = ctxRef.current
      const canvas = canvasRef.current
      if (!ctx || !canvas) return

      // If we already had content, we need to redraw the last snapshot after resizing
      if (undoStackRef.current.length > 0) {
        const last = undoStackRef.current[undoStackRef.current.length - 1]
        restoreSnapshot(last)
      } else {
        // Initialize history with a blank snapshot
        const blank = ctx.getImageData(0, 0, canvas.width, canvas.height)
        undoStackRef.current.push(blank)
        notifyHistory()
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [width, height])

    // Initialize on mount
    useEffect(() => {
      setupCanvas()
      const ctx = ctxRef.current
      const canvas = canvasRef.current
      if (!ctx || !canvas) return
      const blank = ctx.getImageData(0, 0, canvas.width, canvas.height)
      undoStackRef.current = [blank]
      redoStackRef.current = []
      notifyHistory()
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useImperativeHandle(
      ref,
      (): PaintCanvasHandle => ({
        undo: () => {
          const canvas = canvasRef.current
          const ctx = ctxRef.current
          if (!canvas || !ctx) return
          if (undoStackRef.current.length <= 1) return
          const last = undoStackRef.current.pop()!
          redoStackRef.current.push(last)
          const previous = undoStackRef.current[undoStackRef.current.length - 1]
          restoreSnapshot(previous)
          notifyHistory()
        },
        redo: () => {
          const canvas = canvasRef.current
          const ctx = ctxRef.current
          if (!canvas || !ctx) return
          if (redoStackRef.current.length === 0) return
          const redo = redoStackRef.current.pop()!
          undoStackRef.current.push(redo)
          restoreSnapshot(redo)
          notifyHistory()
        },
        clear: () => {
          const canvas = canvasRef.current
          const ctx = ctxRef.current
          if (!canvas || !ctx) return
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          saveSnapshot()
        },
        exportImage: (fileName = 'painting.png') => {
          const canvas = canvasRef.current
          if (!canvas) return
          // Export current visual as PNG
          const link = document.createElement('a')
          link.download = fileName
          link.href = canvas.toDataURL('image/png')
          link.click()
        },
      }),
      [dpr],
    )

    return (
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.floor(width * dpr))}
        height={Math.max(1, Math.floor(height * dpr))}
        style={{ width, height, touchAction: 'none', background: '#ffffff' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
    )
  },
)

PaintCanvas.displayName = 'PaintCanvas'