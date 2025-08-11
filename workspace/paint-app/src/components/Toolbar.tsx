export type ToolbarProps = {
  brushColor: string
  onBrushColorChange: (color: string) => void
  brushSize: number
  onBrushSizeChange: (size: number) => void
  isEraser: boolean
  onToggleEraser: () => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  onExport: () => void
}

export function Toolbar({
  brushColor,
  onBrushColorChange,
  brushSize,
  onBrushSizeChange,
  isEraser,
  onToggleEraser,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  onExport,
}: ToolbarProps) {
  return (
    <div style={{
      display: 'flex',
      gap: 12,
      alignItems: 'center',
      padding: '8px 12px',
      borderBottom: '1px solid #e5e7eb',
      background: '#f8fafc',
      position: 'sticky',
      top: 0,
      zIndex: 10,
    }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>Color</span>
        <input
          type="color"
          value={brushColor}
          onChange={(e) => onBrushColorChange(e.target.value)}
          aria-label="Brush color"
        />
      </label>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>Size</span>
        <input
          type="range"
          min={1}
          max={80}
          value={brushSize}
          onChange={(e) => onBrushSizeChange(Number(e.target.value))}
          aria-label="Brush size"
        />
        <span style={{ minWidth: 28, textAlign: 'right' }}>{brushSize}px</span>
      </label>

      <button onClick={onToggleEraser} aria-pressed={isEraser} style={{
        background: isEraser ? '#1f2937' : undefined,
        color: isEraser ? '#fff' : undefined,
      }}>
        {isEraser ? 'Eraser On' : 'Eraser'}
      </button>

      <button onClick={onUndo} disabled={!canUndo}>Undo</button>
      <button onClick={onRedo} disabled={!canRedo}>Redo</button>

      <div style={{ flex: 1 }} />

      <button onClick={onClear}>Clear</button>
      <button onClick={onExport}>Export PNG</button>
    </div>
  )
}