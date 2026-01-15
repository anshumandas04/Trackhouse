'use client'

import { memo, useRef } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import type { Block as BlockType } from '@/lib/hooks/use-blocks'

interface BlockProps {
    block: BlockType
    isSelected: boolean
    zoom: number
    onSelect: () => void
    onDragStart: (clientX: number, clientY: number) => void
    onAnchorDragStart: (anchor: 'top' | 'bottom' | 'left' | 'right', clientX: number, clientY: number) => void
    onShiftTime?: (direction: 'up' | 'down') => void
}

// Military Tactical Theme - Color by type
const TYPE_COLORS: Record<BlockType['block_type'], { border: string; accent: string; code: string }> = {
    task: { border: '#3B82F6', accent: 'rgba(59,130,246,0.2)', code: 'TSK' },
    bug: { border: '#EF4444', accent: 'rgba(239,68,68,0.2)', code: 'BUG' },
    feature: { border: '#A855F7', accent: 'rgba(168,85,247,0.2)', code: 'FTR' },
    meeting: { border: '#D4A853', accent: 'rgba(212,168,83,0.2)', code: 'MTG' },
    note: { border: '#6B7280', accent: 'rgba(107,114,128,0.2)', code: 'NTE' },
    idea: { border: '#10B981', accent: 'rgba(16,185,129,0.2)', code: 'IDX' },
}

// Status indicators
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    todo: { bg: '#1E1E1E', text: '#6B6B6B' },
    in_progress: { bg: 'rgba(59,130,246,0.2)', text: '#3B82F6' },
    review: { bg: 'rgba(212,168,83,0.2)', text: '#D4A853' },
    done: { bg: 'rgba(74,222,128,0.2)', text: '#4ADE80' },
}

function Block({
    block,
    isSelected,
    zoom,
    onSelect,
    onDragStart,
    onAnchorDragStart,
    onShiftTime,
}: BlockProps) {
    const blockRef = useRef<HTMLDivElement>(null)
    const typeConfig = TYPE_COLORS[block.block_type]
    const statusConfig = STATUS_COLORS[block.status] || STATUS_COLORS.todo

    const handleMouseDown = (e: React.MouseEvent) => {
        const state = useCanvasStore.getState()

        if (state.interaction.drawingWire) {
            e.stopPropagation()
            e.preventDefault()

            if (state.interaction.drawingWire.sourceBlockId === block.id) {
                return
            }

            const drawingWire = state.interaction.drawingWire
            const sourceBlock = state.blocks.find(b => b.id === drawingWire.sourceBlockId)
            if (!sourceBlock) return

            const sourceX = sourceBlock.x + sourceBlock.width / 2
            const sourceY = sourceBlock.y + sourceBlock.height / 2
            const targetX = block.x + block.width / 2
            const targetY = block.y + block.height / 2

            let targetAnchor: 'top' | 'bottom' | 'left' | 'right' = 'left'
            const dx = targetX - sourceX
            const dy = targetY - sourceY

            if (Math.abs(dx) > Math.abs(dy)) {
                targetAnchor = dx > 0 ? 'left' : 'right'
            } else {
                targetAnchor = dy > 0 ? 'top' : 'bottom'
            }

            const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
            completeDrawingWire(block.id, targetAnchor)
            return
        }

        e.stopPropagation()
        onSelect()
        onDragStart(e.clientX, e.clientY)
    }

    const handleAnchorMouseDown = (anchor: 'top' | 'bottom' | 'left' | 'right') => (e: React.MouseEvent | React.TouchEvent) => {
        const state = useCanvasStore.getState()

        const clientX = 'clientX' in e ? e.clientX : e.touches[0]?.clientX || 0
        const clientY = 'clientY' in e ? e.clientY : e.touches[0]?.clientY || 0

        if (state.interaction.drawingWire) {
            e.stopPropagation()
            e.preventDefault()

            if (state.interaction.drawingWire.sourceBlockId === block.id) {
                const cancelDrawingWire = useCanvasStore.getState().cancelDrawingWire
                cancelDrawingWire()
                return
            }

            const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
            completeDrawingWire(block.id, anchor)
            return
        }

        e.stopPropagation()
        e.preventDefault()
        onAnchorDragStart(anchor, clientX, clientY)
    }

    return (
        <div
            ref={blockRef}
            className="group absolute cursor-pointer pointer-events-auto transition-all duration-200"
            style={{
                left: block.x,
                top: block.y,
                width: block.width,
                height: block.height,
            }}
            onMouseDown={handleMouseDown}
        >
            {/* === TACTICAL CARD FRAME === */}
            <div
                className={`
                    absolute inset-0 bg-[#0C0C0C] border transition-all duration-200
                    ${isSelected
                        ? 'border-[#D4A853] shadow-[0_0_20px_rgba(212,168,83,0.3)]'
                        : 'border-[rgba(212,168,83,0.2)] hover:border-[rgba(212,168,83,0.4)]'
                    }
                `}
                style={{
                    borderLeftWidth: '3px',
                    borderLeftColor: typeConfig.border,
                }}
            >
                {/* Corner Brackets */}
                <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#D4A853]/30" />
                <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#D4A853]/30" />

                {/* Scanline Overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-30 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(212,168,83,0.02)_2px,rgba(212,168,83,0.02)_4px)]" />
            </div>

            {/* === CONTENT === */}
            <div className="relative h-full p-3 flex flex-col z-10">
                {/* Header Row */}
                <div className="flex items-start justify-between mb-2">
                    {/* Type Badge */}
                    <div
                        className="px-1.5 py-0.5 text-[8px] font-mono tracking-wider border"
                        style={{
                            borderColor: typeConfig.border,
                            color: typeConfig.border,
                            backgroundColor: typeConfig.accent
                        }}
                    >
                        [{typeConfig.code}]
                    </div>

                    {/* Status Indicator */}
                    <div
                        className="px-1.5 py-0.5 text-[8px] font-mono tracking-wider uppercase"
                        style={{
                            backgroundColor: statusConfig.bg,
                            color: statusConfig.text,
                        }}
                    >
                        {block.status.replace('_', ' ')}
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-sm font-medium text-[#E5E5E5] leading-tight line-clamp-2">
                    {block.title}
                </h3>

                {/* Description */}
                {block.description && (
                    <p className="text-[10px] text-[#6B6B6B] mt-2 line-clamp-2 leading-relaxed font-mono">
                        {block.description}
                    </p>
                )}

                {/* Footer */}
                <div className="mt-auto pt-2 flex items-center justify-between border-t border-[rgba(212,168,83,0.1)]">
                    {/* Operator Badge */}
                    <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 bg-[#1E1E1E] border border-[rgba(212,168,83,0.2)] flex items-center justify-center">
                            <span className="text-[8px] font-mono text-[#D4A853]">
                                {block.owner_id ? 'OP' : '??'}
                            </span>
                        </div>
                    </div>

                    {/* Priority */}
                    <div className="text-[8px] font-mono text-[#6B6B6B] tracking-wider uppercase">
                        PRI: {block.priority}
                    </div>
                </div>
            </div>

            {/* === CONNECTION ANCHORS === */}
            <div className={`transition-opacity duration-200 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <Anchor position="top" onMouseDown={handleAnchorMouseDown('top')} onTouchStart={handleAnchorMouseDown('top')} />
                <Anchor position="bottom" onMouseDown={handleAnchorMouseDown('bottom')} onTouchStart={handleAnchorMouseDown('bottom')} />
                <Anchor position="left" onMouseDown={handleAnchorMouseDown('left')} onTouchStart={handleAnchorMouseDown('left')} />
                <Anchor position="right" onMouseDown={handleAnchorMouseDown('right')} onTouchStart={handleAnchorMouseDown('right')} />
            </div>

            {/* === TIME SHIFT CONTROLS === */}
            <div className={`absolute -right-7 top-1/2 -translate-y-1/2 flex flex-col gap-0.5 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'} transition-opacity`}>
                <button
                    onClick={(e) => { e.stopPropagation(); onShiftTime?.('up') }}
                    className="w-5 h-5 bg-[#141414] border border-[rgba(212,168,83,0.2)] text-[#D4A853] hover:bg-[#1E1E1E] hover:border-[#D4A853]/50 flex items-center justify-center"
                >
                    <span className="text-[10px]">▲</span>
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onShiftTime?.('down') }}
                    className="w-5 h-5 bg-[#141414] border border-[rgba(212,168,83,0.2)] text-[#D4A853] hover:bg-[#1E1E1E] hover:border-[#D4A853]/50 flex items-center justify-center"
                >
                    <span className="text-[10px]">▼</span>
                </button>
            </div>
        </div>
    )
}

// Tactical Anchor Point
function Anchor({
    position,
    onMouseDown,
    onTouchStart,
}: {
    position: 'top' | 'bottom' | 'left' | 'right'
    onMouseDown: (e: React.MouseEvent | React.TouchEvent) => void
    onTouchStart: (e: React.MouseEvent | React.TouchEvent) => void
}) {
    const positionStyles: Record<string, React.CSSProperties> = {
        top: { top: -4, left: '50%', transform: 'translateX(-50%)' },
        bottom: { bottom: -4, left: '50%', transform: 'translateX(-50%)' },
        left: { left: -4, top: '50%', transform: 'translateY(-50%)' },
        right: { right: -4, top: '50%', transform: 'translateY(-50%)' },
    }

    return (
        <div
            className="absolute w-2 h-2 bg-[#D4A853] border border-[#0C0C0C] cursor-pointer hover:scale-150 hover:bg-[#4ADE80] active:scale-125 transition-all z-50 pointer-events-auto"
            style={positionStyles[position]}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
        />
    )
}

export default memo(Block)
