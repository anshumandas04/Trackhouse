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

// HeisenCore Themes
const THEMES: Record<BlockType['block_type'], string> = {
    task: 'from-blue-500/10 to-blue-600/5 hover:border-blue-500/50 border-blue-500/20 shadow-blue-500/10',
    bug: 'from-red-500/10 to-red-600/5 hover:border-red-500/50 border-red-500/20 shadow-red-500/10',
    feature: 'from-purple-500/10 to-purple-600/5 hover:border-purple-500/50 border-purple-500/20 shadow-purple-500/10',
    meeting: 'from-amber-500/10 to-amber-600/5 hover:border-amber-500/50 border-amber-500/20 shadow-amber-500/10',
    note: 'from-slate-500/10 to-slate-600/5 hover:border-slate-500/50 border-slate-500/20 shadow-slate-500/10',
    idea: 'from-emerald-500/10 to-emerald-600/5 hover:border-emerald-500/50 border-emerald-500/20 shadow-emerald-500/10',
}

const GLOWS: Record<BlockType['block_type'], string> = {
    task: 'group-hover:shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)]',
    bug: 'group-hover:shadow-[0_0_30px_-5px_rgba(239,68,68,0.3)]',
    feature: 'group-hover:shadow-[0_0_30px_-5px_rgba(168,85,247,0.3)]',
    meeting: 'group-hover:shadow-[0_0_30px_-5px_rgba(245,158,11,0.3)]',
    note: 'group-hover:shadow-[0_0_30px_-5px_rgba(100,116,139,0.3)]',
    idea: 'group-hover:shadow-[0_0_30px_-5px_rgba(16,185,129,0.3)]',
}

const BLOCK_ICONS: Record<BlockType['block_type'], string> = {
    task: '🟦',
    bug: '🟥',
    feature: '🟪',
    meeting: '🟨',
    note: '⬜',
    idea: '🟩',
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

    const handleMouseDown = (e: React.MouseEvent) => {
        const state = useCanvasStore.getState()
        
        // If wire drawing is active, complete the connection to this block
        if (state.interaction.drawingWire) {
            e.stopPropagation()
            e.preventDefault()
            
            // Don't connect to source block - but also don't cancel
            if (state.interaction.drawingWire.sourceBlockId === block.id) {
                console.log('Clicked on source block during wire drawing - ignoring but keeping wire active')
                return
            }
            
            // Determine which anchor to connect to based on relative position
            const drawingWire = state.interaction.drawingWire
            const sourceBlock = state.blocks.find(b => b.id === drawingWire.sourceBlockId)
            if (!sourceBlock) return
            
            // Calculate best anchor based on relative position
            const sourceX = sourceBlock.x + sourceBlock.width / 2
            const sourceY = sourceBlock.y + sourceBlock.height / 2
            const targetX = block.x + block.width / 2
            const targetY = block.y + block.height / 2
            
            let targetAnchor: 'top' | 'bottom' | 'left' | 'right' = 'left'
            const dx = targetX - sourceX
            const dy = targetY - sourceY
            
            // Choose anchor based on direction
            if (Math.abs(dx) > Math.abs(dy)) {
                targetAnchor = dx > 0 ? 'left' : 'right'
            } else {
                targetAnchor = dy > 0 ? 'top' : 'bottom'
            }
            
            console.log('✅ Block mouseDown: Completing wire connection to:', block.id, targetAnchor)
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
        
        // Handle both mouse and touch events
        const clientX = 'clientX' in e ? e.clientX : e.touches[0]?.clientX || 0
        const clientY = 'clientY' in e ? e.clientY : e.touches[0]?.clientY || 0
        
        // If wire drawing is active and this is not the source block, complete connection
        if (state.interaction.drawingWire) {
            e.stopPropagation()
            e.preventDefault()
            
            if (state.interaction.drawingWire.sourceBlockId === block.id) {
                // Clicking anchor on source block - cancel wire drawing (intentional cancel)
                console.log('⚠️ Clicking source anchor - intentionally canceling wire drawing')
                const cancelDrawingWire = useCanvasStore.getState().cancelDrawingWire
                cancelDrawingWire()
                return
            }
            
            // Complete connection to this anchor
            console.log('Completing wire connection on anchor click/tap to:', block.id, anchor)
            const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
            completeDrawingWire(block.id, anchor)
            return
        }
        
        // Start wire drawing from this anchor
        e.stopPropagation()
        e.preventDefault()
        onAnchorDragStart(anchor, clientX, clientY)
    }

    return (
    <div
        ref={blockRef}
        className={`
                group absolute cursor-pointer pointer-events-auto
                rounded-2xl border backdrop-blur-xl
                bg-gradient-to-br transition-all duration-300
                ${THEMES[block.block_type]}
                ${GLOWS[block.block_type]}
                ${isSelected ? 'ring-1 ring-white/50 scale-[1.02] z-50 !shadow-[0_0_40px_-5px_rgba(255,255,255,0.1)]' : 'z-10'}
            `}
        style={{
            left: block.x,
            top: block.y,
            width: block.width,
            height: block.height,
            transformOrigin: 'center',
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={(e) => {
            // Handle tap/touch for wire completion
            const state = useCanvasStore.getState()
            if (state.interaction.drawingWire && state.interaction.drawingWire.sourceBlockId !== block.id) {
                e.stopPropagation()
                e.preventDefault()
                
                // Determine which anchor to connect to
                const drawingWire = state.interaction.drawingWire
                const sourceBlock = state.blocks.find(b => b.id === drawingWire.sourceBlockId)
                if (!sourceBlock) return
                
                // Calculate best anchor based on relative position
                const sourceX = sourceBlock.x + sourceBlock.width / 2
                const sourceY = sourceBlock.y + sourceBlock.height / 2
                const targetX = block.x + block.width / 2
                const targetY = block.y + block.height / 2
                
                let targetAnchor: 'top' | 'bottom' | 'left' | 'right' = 'left'
                const dx = targetX - sourceX
                const dy = targetY - sourceY
                
                // Choose anchor based on direction
                if (Math.abs(dx) > Math.abs(dy)) {
                    targetAnchor = dx > 0 ? 'left' : 'right'
                } else {
                    targetAnchor = dy > 0 ? 'top' : 'bottom'
                }
                
                console.log('Completing wire connection on touch to:', block.id, targetAnchor)
                const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
                completeDrawingWire(block.id, targetAnchor)
                return
            }
        }}
        onMouseUp={(e) => {
            // If wire drawing is active, let the canvas handle mouse up completely
            const state = useCanvasStore.getState()
            if (state.interaction.drawingWire) {
                e.stopPropagation()
                e.preventDefault()
                // Don't handle block mouse up during wire drawing
                return
            }
        }}
        onClick={(e) => {
            // Handle clicks during wire drawing to complete connection
            const state = useCanvasStore.getState()
            if (state.interaction.drawingWire) {
                e.stopPropagation()
                e.preventDefault()
                
                // Don't connect to source block
                if (state.interaction.drawingWire.sourceBlockId === block.id) {
                    console.log('Clicked on source block during wire drawing - ignoring')
                    return
                }
                
                // Determine which anchor to connect to
                const drawingWire = state.interaction.drawingWire
                const sourceBlock = state.blocks.find(b => b.id === drawingWire.sourceBlockId)
                if (!sourceBlock) {
                    console.warn('Source block not found for wire connection')
                    return
                }
                
                // Calculate best anchor based on relative position
                const sourceX = sourceBlock.x + sourceBlock.width / 2
                const sourceY = sourceBlock.y + sourceBlock.height / 2
                const targetX = block.x + block.width / 2
                const targetY = block.y + block.height / 2
                
                let targetAnchor: 'top' | 'bottom' | 'left' | 'right' = 'left'
                const dx = targetX - sourceX
                const dy = targetY - sourceY
                
                // Choose anchor based on direction
                if (Math.abs(dx) > Math.abs(dy)) {
                    targetAnchor = dx > 0 ? 'left' : 'right'
                } else {
                    targetAnchor = dy > 0 ? 'top' : 'bottom'
                }
                
                console.log('✅ Completing wire connection on block click to:', block.id, targetAnchor)
                const completeDrawingWire = useCanvasStore.getState().completeDrawingWire
                completeDrawingWire(block.id, targetAnchor)
                return
            }
        }}
    >
        {/* Inner Highlight Border */}
        <div className="absolute inset-0 rounded-2xl border border-white/5 pointer-events-none" />

        {/* Block content */}
        <div className="p-4 h-full flex flex-col relative z-10">
            <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-lg shadow-inner">
                    {BLOCK_ICONS[block.block_type]}
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-200 text-sm leading-tight truncate">
                        {block.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${block.status === 'done' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' :
                                block.status === 'in_progress' ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]' :
                                    'bg-slate-500'
                            }`} />
                        <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                            {block.status.replace('_', ' ')}
                        </span>
                    </div>
                </div>
            </div>

            {block.description && (
                <p className="text-slate-400 text-xs mt-3 line-clamp-3 leading-relaxed opacity-80 pl-1">
                    {block.description}
                </p>
            )}

            {/* Footer Metadata */}
            <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between">
                {/* Assignee Avatar Stub */}
                <div className="flex -space-x-1.5">
                    <div className="w-5 h-5 rounded-full bg-slate-700 border border-[#0F1012] flex items-center justify-center text-[8px] text-white">
                        {block.owner_id ? 'U' : '?'}
                    </div>
                </div>
                <span className="text-[9px] text-slate-600 font-mono bg-white/5 px-1.5 py-0.5 rounded">
                    {block.priority}
                </span>
            </div>
        </div>

        {/* Connection anchors (visible on hover or selected) */}
        <div className={`transition-opacity duration-200 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} pointer-events-none`}>
            <Anchor position="top" onMouseDown={handleAnchorMouseDown('top')} onTouchStart={handleAnchorMouseDown('top')} />
            <Anchor position="bottom" onMouseDown={handleAnchorMouseDown('bottom')} onTouchStart={handleAnchorMouseDown('bottom')} />
            <Anchor position="left" onMouseDown={handleAnchorMouseDown('left')} onTouchStart={handleAnchorMouseDown('left')} />
            <Anchor position="right" onMouseDown={handleAnchorMouseDown('right')} onTouchStart={handleAnchorMouseDown('right')} />
        </div>

        {/* Resize handle */}
        {isSelected && (
            <div
                className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
                style={{
                    background: 'linear-gradient(135deg, transparent 50%, rgba(59, 130, 246, 0.5) 50%)',
                    borderRadius: '0 0 0.75rem 0',
                }}
            />
        )}

        {/* Time Shift Controls (Master Prompt Requirement) */}
        <div className={`absolute -right-6 top-1/2 -translate-y-1/2 flex flex-col gap-1 ${isSelected ? 'opacity-100' : 'opacity-0 hover:opacity-100'} transition-opacity`}>
            <button
                onClick={(e) => { e.stopPropagation(); onShiftTime?.('up') }} // Up = Earlier
                className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-600 shadow-sm"
                title="Move earlier"
            >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
            </button>
            <button
                onClick={(e) => { e.stopPropagation(); onShiftTime?.('down') }} // Down = Later
                className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-600 shadow-sm"
                title="Move later"
            >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
        </div>
    </div>
)
}

// Connection anchor point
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
        top: { top: -6, left: '50%', transform: 'translateX(-50%)' },
        bottom: { bottom: -6, left: '50%', transform: 'translateX(-50%)' },
        left: { left: -6, top: '50%', transform: 'translateY(-50%)' },
        right: { right: -6, top: '50%', transform: 'translateY(-50%)' },
    }

    return (
        <div
            className="absolute w-3 h-3 rounded-full bg-blue-500 border-2 border-white cursor-pointer hover:scale-125 active:scale-110 transition-transform z-50 pointer-events-auto touch-manipulation"
            style={positionStyles[position]}
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
            title={`Connect from ${position}`}
        />
    )
}

export default memo(Block)
