'use client'

import { useMemo } from 'react'
import { useCanvasStore, WIRE_COLORS } from '@/lib/store/canvas-store'
import type { Wire } from '@/lib/hooks/use-wires'
import type { Block } from '@/lib/hooks/use-blocks'

// Calculate anchor position
function getAnchorPosition(
    block: Block,
    anchor: Wire['source_anchor']
): { x: number; y: number } {
    const x = block.x
    const y = block.y
    const w = block.width
    const h = block.height

    switch (anchor) {
        case 'top': return { x: x + w / 2, y: y }
        case 'bottom': return { x: x + w / 2, y: y + h }
        case 'left': return { x: x, y: y + h / 2 }
        case 'right': return { x: x + w, y: y + h / 2 }
    }
}

// Generate bezier path
function getBezierPath(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    sourceAnchor: Wire['source_anchor'],
    targetAnchor: Wire['target_anchor']
): string {
    const dx = Math.abs(x2 - x1)
    const dy = Math.abs(y2 - y1)
    const curvature = Math.min(100, Math.max(50, dx / 3))

    let cp1x = x1, cp1y = y1, cp2x = x2, cp2y = y2

    // Control points
    switch (sourceAnchor) {
        case 'right': cp1x = x1 + curvature; break
        case 'left': cp1x = x1 - curvature; break
        case 'top': cp1y = y1 - curvature; break
        case 'bottom': cp1y = y1 + curvature; break
    }

    switch (targetAnchor) {
        case 'left': cp2x = x2 - curvature; break
        case 'right': cp2x = x2 + curvature; break
        case 'top': cp2y = y2 - curvature; break
        case 'bottom': cp2y = y2 + curvature; break
    }

    return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`
}

export function StaticWireLayer() {
    const wires = useCanvasStore(state => state.wires)
    const blocks = useCanvasStore(state => state.blocks)
    const selectedWireId = useCanvasStore(state => state.interaction.selectedWireId)
    const selectWire = useCanvasStore(state => state.selectWire)

    const blockMap = useMemo(() => {
        const map = new Map<string, Block>()
        blocks.forEach((b) => map.set(b.id, b))
        return map
    }, [blocks])

    return (
        <svg className="absolute top-0 left-0 w-px h-px overflow-visible pointer-events-none z-0">
            <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#3B82F6" />
                </marker>
                <marker id="arrowhead-red" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#EF4444" />
                </marker>
            </defs>
            {wires.map((wire) => {
                const sourceBlock = blockMap.get(wire.source_block_id)
                const targetBlock = blockMap.get(wire.target_block_id)
                if (!sourceBlock || !targetBlock) return null

                const start = getAnchorPosition(sourceBlock, wire.source_anchor)
                const end = getAnchorPosition(targetBlock, wire.target_anchor)
                const path = getBezierPath(start.x, start.y, end.x, end.y, wire.source_anchor, wire.target_anchor)

                return (
                    <g key={wire.id}>
                        {/* Hit Area */}
                        <path
                            d={path}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={20}
                            className="cursor-pointer pointer-events-auto hover:stroke-slate-500/10"
                            onClick={(e) => {
                                e.stopPropagation()
                                selectWire(wire.id)
                            }}
                        />
                        {/* Rendered Wire */}
                        <path
                            d={path}
                            fill="none"
                            stroke={wire.id === selectedWireId ? '#fbbf24' : WIRE_COLORS[wire.wire_type]}
                            strokeWidth={wire.id === selectedWireId ? 3 : 2}
                            strokeDasharray={wire.line_style === 'dashed' ? '8 4' : undefined}
                            markerEnd={wire.wire_type === 'blocked_by' ? 'url(#arrowhead-red)' : 'url(#arrowhead)'}
                            className="transition-all duration-200"
                        />
                    </g>
                )
            })}
        </svg>
    )
}

export function ActiveWireLayer() {
    const drawingWire = useCanvasStore(state => state.interaction.drawingWire)
    const blocks = useCanvasStore(state => state.blocks)
    const viewport = useCanvasStore(state => state.viewport)

    if (!drawingWire) return null

    const sourceBlock = blocks.find(b => b.id === drawingWire.sourceBlockId)
    if (!sourceBlock) return null

    const start = getAnchorPosition(sourceBlock, drawingWire.sourceAnchor)

    // Start Position Projected
    const screenStartX = start.x * viewport.zoom + viewport.x
    const screenStartY = start.y * viewport.zoom + viewport.y

    // End Position (from mouse or snap) is already calculated below as screenEndX/Y
    // wait I see duplication in my previous bad edit. 
    // lines 133-140 were valid attempts but I never used the variables endX/endY
    // and I seemingly wanted screenEndX/Y to be the final ones.
    // Let's clean up the unused variables and ensure screenStartX/Y are defined.
    // So here I just need to project it. 

    // BUT! I want to show a highlight effect if snapped.

    const screenEndX = drawingWire.mouseX * viewport.zoom + viewport.x
    const screenEndY = drawingWire.mouseY * viewport.zoom + viewport.y

    const isSnapped = !!drawingWire.snappedAnchor

    return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-[100] overflow-visible">
            <line
                x1={screenStartX}
                y1={screenStartY}
                x2={screenEndX}
                y2={screenEndY}
                stroke={isSnapped ? '#10B981' : '#3B82F6'} // Green when snapped
                strokeWidth={(isSnapped ? 4 : 2) * viewport.zoom}
                strokeDasharray={isSnapped ? undefined : `${8 * viewport.zoom} ${4 * viewport.zoom}`}
                className="opacity-80 transition-colors duration-200"
            />
            <circle
                cx={screenEndX}
                cy={screenEndY}
                r={(isSnapped ? 8 : 4) * viewport.zoom} // Larger dot when snapped
                fill={isSnapped ? '#10B981' : '#3B82F6'}
                className="transition-all duration-200"
            />
            {isSnapped && (
                <circle
                    cx={screenEndX}
                    cy={screenEndY}
                    r={12 * viewport.zoom}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth={2}
                    className="animate-ping opacity-50"
                />
            )}
        </svg>
    )
}
