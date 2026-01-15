'use client'

import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { motion } from 'framer-motion'
import type { Block } from '@/lib/hooks/use-blocks'
import { useCanvasStore } from '@/lib/store/canvas-store'
import BacklogDrawer from './BacklogDrawer'

const BLOCK_TYPES: { type: Block['block_type']; icon: string; label: string; code: string }[] = [
    { type: 'task', icon: '◆', label: 'Task', code: 'TSK' },
    { type: 'bug', icon: '⚠', label: 'Bug', code: 'BUG' },
    { type: 'feature', icon: '★', label: 'Feature', code: 'FTR' },
    { type: 'meeting', icon: '◎', label: 'Meeting', code: 'MTG' },
    { type: 'note', icon: '▤', label: 'Note', code: 'NTE' },
    { type: 'idea', icon: '◈', label: 'Idea', code: 'IDX' },
]

const VIEW_MODES: { value: 'day' | 'week' | 'sprint'; label: string }[] = [
    { value: 'day', label: 'DAY' },
    { value: 'week', label: 'WEEK' },
    { value: 'sprint', label: 'SPRINT' },
]

export default function CanvasSidebar() {
    const [draggedType, setDraggedType] = useState<Block['block_type'] | null>(null)

    // Store
    const viewMode = useCanvasStore(state => state.viewport.viewMode)
    const setViewMode = useCanvasStore(state => state.setViewMode)
    const addBlock = useCanvasStore(state => state.addBlock)
    const viewport = useCanvasStore(state => state.viewport)
    const canvasId = useCanvasStore(state => state.canvasId)

    function handleDragStart(e: React.DragEvent, type: Block['block_type']) {
        setDraggedType(type)
        e.dataTransfer.setData('application/react-dnd-type', type)
        e.dataTransfer.effectAllowed = 'copy'
    }

    function handleDragEnd() {
        setDraggedType(null)
    }

    function handleCreateBlock(type: Block['block_type'], title: string) {
        if (!canvasId) return

        const x = (-viewport.x + 400) / viewport.zoom
        const y = (-viewport.y + 300) / viewport.zoom

        const newBlock: Block = {
            id: uuidv4(),
            canvas_id: canvasId,
            block_type: type,
            title: title,
            x: x,
            y: y,
            width: 280,
            height: 140,
            status: 'todo',
            priority: 'medium',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            metadata: { checklist: [] },
            owner_id: null,
            start_time: null,
            end_time: null,
            is_time_locked: false
        }

        addBlock(newBlock)
        addBlock(newBlock)
        // Persistence is now handled in the store
    }

    return (
        <div className="w-56 bg-[#0C0C0C] border-r border-[rgba(212,168,83,0.15)] flex flex-col h-full tactical-scanline">
            {/* === PANEL HEADER === */}
            <div className="p-3 border-b border-[rgba(212,168,83,0.15)] bg-[#141414]">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#D4A853]" />
                    <span className="text-[10px] font-mono tracking-[0.2em] text-[#D4A853] uppercase">
                        COMMAND PANEL
                    </span>
                </div>
            </div>

            {/* === TEMPORAL CONTROL === */}
            <div className="p-3 border-b border-[rgba(212,168,83,0.1)]">
                <div className="data-label mb-2 flex items-center gap-2">
                    <span className="text-[#6B6B6B]">◷</span>
                    TEMPORAL VIEW
                </div>
                <div className="flex gap-1">
                    {VIEW_MODES.map((mode) => (
                        <button
                            key={mode.value}
                            onClick={() => setViewMode(mode.value)}
                            className={`
                                flex-1 px-2 py-1.5 text-[9px] font-mono tracking-[0.1em] uppercase transition-all
                                border
                                ${viewMode === mode.value
                                    ? 'bg-[#D4A853]/20 text-[#D4A853] border-[#D4A853]/50'
                                    : 'bg-[#141414] text-[#6B6B6B] border-[rgba(212,168,83,0.1)] hover:border-[#D4A853]/30 hover:text-[#D4A853]'
                                }
                            `}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* === ASSET DEPLOYMENT === */}
            <div className="p-3 border-b border-[rgba(212,168,83,0.1)] flex-1">
                <div className="data-label mb-3 flex items-center gap-2">
                    <span className="text-[#6B6B6B]">◇</span>
                    DEPLOY ASSETS
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                    {BLOCK_TYPES.map(({ type, icon, label, code }) => (
                        <div
                            key={type}
                            draggable
                            onDragStart={(e) => {
                                handleDragStart(e, type)
                            }}
                            onDragEnd={handleDragEnd}
                            onClick={() => handleCreateBlock(type, `New ${label}`)}
                            className={`
                                group relative flex flex-col items-center gap-1 p-2.5
                                bg-[#141414] border border-[rgba(212,168,83,0.1)]
                                hover:border-[#D4A853]/40 hover:bg-[#1A1A1A]
                                cursor-grab active:cursor-grabbing transition-all
                                ${draggedType === type ? 'opacity-50' : ''}
                            `}
                        >
                            {/* Asset Icon */}
                            <span className="text-lg text-[#D4A853] group-hover:scale-110 transition-transform">
                                {icon}
                            </span>
                            {/* Asset Code */}
                            <span className="text-[8px] font-mono tracking-[0.15em] text-[#6B6B6B] group-hover:text-[#D4A853]">
                                [{code}]
                            </span>
                        </div>
                    ))}
                </div>

                {/* Deploy Hint */}
                <div className="mt-3 p-2 bg-[#141414] border border-[rgba(212,168,83,0.1)] border-l-2 border-l-[#D4A853]/50">
                    <p className="text-[9px] font-mono text-[#6B6B6B] leading-relaxed">
                        <span className="text-[#D4A853]">▸</span> DRAG to deploy on battlefield
                    </p>
                </div>
            </div>

            {/* === TACTICAL CONTROLS === */}
            <div className="p-3 border-b border-[rgba(212,168,83,0.1)]">
                <div className="data-label mb-2 flex items-center gap-2">
                    <span className="text-[#6B6B6B]">⌘</span>
                    CONTROLS
                </div>
                <div className="space-y-1.5 text-[9px] font-mono">
                    <div className="flex justify-between items-center text-[#6B6B6B]">
                        <span>NAVIGATE</span>
                        <span className="px-1 bg-[#1E1E1E] border border-[rgba(212,168,83,0.1)] text-[#D4A853]">
                            SHIFT+DRAG
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-[#6B6B6B]">
                        <span>ZOOM</span>
                        <span className="px-1 bg-[#1E1E1E] border border-[rgba(212,168,83,0.1)] text-[#D4A853]">
                            CTRL+SCROLL
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-[#6B6B6B]">
                        <span>CONNECT</span>
                        <span className="px-1 bg-[#1E1E1E] border border-[rgba(212,168,83,0.1)] text-[#D4A853]">
                            ANCHOR DRAG
                        </span>
                    </div>
                </div>
            </div>

            {/* === SYSTEM STATUS === */}
            <div className="p-3 bg-[#0A0A0A] border-t border-[rgba(212,168,83,0.1)]">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-[#4ADE80] status-online" />
                        <span className="text-[8px] font-mono text-[#6B6B6B] tracking-wider">
                            GRID ONLINE
                        </span>
                    </div>
                    <span className="text-[8px] font-mono text-[#4A5D4A]">v3.0.0</span>
                </div>
            </div>

            <BacklogDrawer />
        </div>
    )
}
