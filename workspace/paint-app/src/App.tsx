import { useRef, useState, useEffect } from 'react'
import './App.css'
import { PaintCanvas, type PaintCanvasHandle } from './components/PaintCanvas'
import { Toolbar } from './components/Toolbar'

function App() {
  const [brushColor, setBrushColor] = useState('#1f2937')
  const [brushSize, setBrushSize] = useState(8)
  const [isEraser, setIsEraser] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const [viewport, setViewport] = useState({ width: 800, height: 600 })

  const canvasRef = useRef<PaintCanvasHandle | null>(null)

  useEffect(() => {
    const updateSize = () => {
      const padding = 24
      const maxWidth = Math.max(300, window.innerWidth - padding * 2)
      const maxHeight = Math.max(300, window.innerHeight - 120)
      setViewport({ width: maxWidth, height: maxHeight })
    }
    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Toolbar
        brushColor={brushColor}
        onBrushColorChange={(c) => { setBrushColor(c); setIsEraser(false) }}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        isEraser={isEraser}
        onToggleEraser={() => setIsEraser((v) => !v)}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onClear={() => canvasRef.current?.clear()}
        onExport={() => canvasRef.current?.exportImage()}
      />

      <div style={{ display: 'flex', justifyContent: 'center', padding: 12 }}>
        <div style={{ boxShadow: '0 1px 8px rgba(0,0,0,0.12)', background: '#fff' }}>
          <PaintCanvas
            ref={canvasRef}
            width={viewport.width}
            height={viewport.height}
            brushColor={brushColor}
            brushSize={brushSize}
            isEraser={isEraser}
            onHistoryChange={({ canUndo, canRedo }) => { setCanUndo(canUndo); setCanRedo(canRedo) }}
          />
        </div>
      </div>
    </div>
  )
}

export default App
