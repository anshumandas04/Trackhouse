'use client'

import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { motion } from 'framer-motion'
import type { Block } from '@/lib/hooks/use-blocks'
import { useCanvasStore } from '@/lib/store/canvas-store'
import BacklogDrawer from './BacklogDrawer'

const BLOCK_TYPES: { type: Block['block_type']; icon: string; label: string; color: string }[] = [
    { type: 'task', icon: '🟦', label: 'Task', color: 'bg-blue-500/20 border-blue-500/30' },
    { type: 'bug', icon: '🟥', label: 'Bug', color: 'bg-red-500/20 border-red-500/30' },
    { type: 'feature', icon: '🟪', label: 'Feature', color: 'bg-purple-500/20 border-purple-500/30' },
    { type: 'meeting', icon: '📅', label: 'Meeting', color: 'bg-amber-500/20 border-amber-500/30' },
    { type: 'note', icon: '📝', label: 'Note', color: 'bg-slate-500/20 border-slate-500/30' },
    { type: 'idea', icon: '💡', label: 'Idea', color: 'bg-emerald-500/20 border-emerald-500/30' },
]

const VIEW_MODES: { value: 'day' | 'week' | 'sprint'; label: string }[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'sprint', label: 'Sprint' },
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

        // Create at center of viewport
        // Viewport center in canvas coords:
        // CenterX = (ViewportWidth/2 - ViewportX) / Zoom

        // Approximating viewport center (assuming standard window size for now or just placing at 100,100 offset from current view)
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
        // Persist logic should be in store or handled here? 
        // Store `addBlock` updates local state. 
        // We should add persistence there or call supabase here.
        // For HeisenCore, let's keep it robust. Store side effect preferred, 
        // but for now let's rely on store's `addBlock` being just state setter 
        // and we handle persistence if not in store.
        // Wait, `canvas-store` `deleteBlock` handles persistence. `addBlock` did NOT have persistence in my implementation!
        // Quick check... `addBlock: (block) => set(...)`. No persistence.
        // That's a consistency gap. I'll fix it in store later.

        // For now, I'll rely on eventual consistency or update store.
        // actually let's fire and forget create here just like delete.
        const { createClient } = require('@/utils/supabase/client')
        const supabase = createClient()
        supabase.from('blocks').insert(newBlock).then()
    }

    return (
        <div className="w-56 bg-[#0F1012]/80 backdrop-blur-xl border-r border-slate-800/50 flex flex-col h-full font-sans">
            {/* View Mode */}
            <div className="p-4 border-b border-white/5">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-3 opacity-70">Perspective</p>
                <div className="flex gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
                    {VIEW_MODES.map((mode) => (
                        <button
                            key={mode.value}
                            onClick={() => setViewMode(mode.value)}
                            className={`flex-1 px-2 py-1.5 text-[10px] uppercase tracking-wider font-medium rounded transition-all duration-300 ${viewMode === mode.value
                                ? 'bg-blue-500/20 text-blue-300 shadow-[0_0_10px_rgba(59,130,246,0.2)] border border-blue-500/20'
                                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Block Palette */}
            <div className="p-4 border-b border-white/5">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-3 opacity-70">Components</p>
                <div className="grid grid-cols-2 gap-2">
                    {BLOCK_TYPES.map(({ type, icon, label, color }) => (
                        <button
                            key={type}
                            draggable
                            onDragStart={(e) => handleDragStart(e, type)}
                            onDragEnd={handleDragEnd}
                            onClick={() => handleCreateBlock(type, `New ${label}`)}
                            className={`
                                group relative flex flex-col items-center gap-2 p-3 rounded-xl border border-white/5
                                bg-gradient-to-br from-white/5 to-transparent
                                hover:from-white/10 hover:to-white/5 hover:border-white/10
                                cursor-grab active:cursor-grabbing
                                transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5
                                ${draggedType === type ? 'opacity-50' : ''}
                              `}
                        >
                            <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-br ${color} blur-xl`} />
                            <span className="text-xl filter drop-shadow-md z-10 group-hover:scale-110 transition-transform">{icon}</span>
                            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wide z-10 group-hover:text-white transition-colors">{label}</span>
                        </button>
                    ))}
                </div>
                <div className="mt-4 p-3 rounded-lg bg-blue-500/5 border border-blue-500/10 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                    <p className="text-[10px] text-blue-400/80">
                        Drag components to orchestrate
                    </p>
                </div>
            </div>



            {/* Shortcuts */}
            <div className="p-4 flex-1">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-3 opacity-70">Controls</p>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="space-y-3"
                >
                    <div className="flex justify-between items-center group">
                        <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors">Pan Canvas</span>
                        <span className="text-[10px] font-mono bg-white/5 px-1.5 py-0.5 rounded text-slate-500 border border-white/5">SPACE + DRAG</span>
                    </div>
                    <div className="flex justify-between items-center group">
                        <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors">Zoom Level</span>
                        <span className="text-[10px] font-mono bg-white/5 px-1.5 py-0.5 rounded text-slate-500 border border-white/5">CTRL + SCROLL</span>
                    </div>
                    <div className="flex justify-between items-center group">
                        <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors">Connect</span>
                        <span className="text-[10px] font-mono bg-white/5 px-1.5 py-0.5 rounded text-slate-500 border border-white/5">DRAG DOTS</span>
                    </div>
                </motion.div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/5 bg-black/20 relative">
                <div className="flex items-center justify-between opacity-50">
                    <span className="text-[10px] text-slate-500 font-mono">Build v2.4.0</span>
                    <div className="flex gap-1">
                        <div className="w-1 h-1 rounded-full bg-slate-600" />
                        <div className="w-1 h-1 rounded-full bg-slate-600" />
                        <div className="w-1 h-1 rounded-full bg-slate-600" />
                    </div>
                </div>
            </div>

            <BacklogDrawer />
        </div>
    )
}
