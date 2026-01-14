'use client'

import { useCanvasStore } from '@/lib/store/canvas-store'
import Block from './Block'

export default function BlockLayer() {
    const blocks = useCanvasStore((state) => state.blocks)
    const viewport = useCanvasStore((state) => state.viewport)
    const interaction = useCanvasStore((state) => state.interaction)

    // Actions
    const selectBlock = useCanvasStore((state) => state.selectBlock)
    const startDragBlock = useCanvasStore((state) => state.startDragBlock)
    const updateBlock = useCanvasStore((state) => state.updateBlock)
    const startDrawingWire = useCanvasStore((state) => state.startDrawingWire)

    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
            {blocks.map((block) => (
                <Block
                    key={block.id}
                    block={block}
                    isSelected={block.id === interaction.selectedBlockId}
                    zoom={viewport.zoom}
                    // Interactions
                    onSelect={() => selectBlock(block.id)}
                    onDragStart={(cx, cy) => {
                        // Store handles logic, Block just reports intention
                        startDragBlock(block.id)
                    }}
                    onAnchorDragStart={(anchor, clientX, clientY) => {
                        console.log('Anchor clicked:', anchor, 'Block:', block.id)
                        // Prevent block selection when starting wire
                        // Don't call onSelect() here - we're starting wire drawing instead
                        
                        // Calculate anchor position in canvas coordinates
                        const w = block.width
                        const h = block.height
                        let anchorX = block.x
                        let anchorY = block.y

                        switch (anchor) {
                            case 'top': anchorX += w / 2; break
                            case 'bottom': anchorX += w / 2; anchorY += h; break
                            case 'left': anchorY += h / 2; break
                            case 'right': anchorX += w; anchorY += h / 2; break
                        }

                        console.log('Starting wire from:', anchorX, anchorY)
                        // Start wire drawing with anchor position as initial mouse position
                        // The mouse move handler will update it on first move
                        startDrawingWire(block.id, anchor, anchorX, anchorY)
                    }}
                    onShiftTime={(direction) => {
                        const step = 50
                        const dy = direction === 'up' ? -step : step
                        updateBlock(block.id, { y: block.y + dy })
                    }}
                />
            ))}
        </div>
    )
}
