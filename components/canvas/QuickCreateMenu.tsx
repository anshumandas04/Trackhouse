'use client'

import { motion } from 'framer-motion'
import { v4 as uuidv4 } from 'uuid'
import { useCanvasStore } from '@/lib/store/canvas-store'
import type { Block } from '@/lib/hooks/use-blocks'

interface QuickCreateMenuProps {
    x: number
    y: number
    sourceBlockId: string
    sourceAnchor: 'top' | 'bottom' | 'left' | 'right'
    onClose: () => void
}

const QUICK_OPTIONS: { type: Block['block_type']; label: string; icon: string; color: string }[] = [
    { type: 'task', label: 'Task', icon: '🟦', color: 'from-blue-500/20 to-blue-600/10 border-blue-500/50' },
    { type: 'note', label: 'Note', icon: '📝', color: 'from-slate-500/20 to-slate-600/10 border-slate-500/50' },
    { type: 'idea', label: 'Idea', icon: '💡', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/50' },
    { type: 'bug', label: 'Bug', icon: '🟥', color: 'from-red-500/20 to-red-600/10 border-red-500/50' }
]

export default function QuickCreateMenu({ x, y, sourceBlockId, sourceAnchor, onClose }: QuickCreateMenuProps) {
    const addBlock = useCanvasStore(state => state.addBlock)
    const completeDrawingWire = useCanvasStore(state => state.completeDrawingWire)
    const canvasId = useCanvasStore(state => state.canvasId)
    const viewport = useCanvasStore(state => state.viewport)

    function handleSelect(type: Block['block_type']) {
        if (!canvasId) return

        // Create new block
        const newBlockId = uuidv4()
        const newBlock: Block = {
            id: newBlockId,
            canvas_id: canvasId,
            block_type: type,
            title: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
            status: 'todo',
            priority: 'medium',
            x: (x - viewport.x) / viewport.zoom - 110, // Center X
            y: (y - viewport.y) / viewport.zoom - 60,  // Center Y
            width: 220,
            height: 120,
            is_time_locked: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            metadata: {},
            owner_id: null
        }

        // Add to store
        addBlock(newBlock)

        // Persist Block
        const { createClient } = require('@/utils/supabase/client')
        const supabase = createClient()
        supabase.from('blocks').insert(newBlock).then()

        // Complete Wire
        // Determine target anchor (opposite of source)
        const targetAnchor =
            sourceAnchor === 'top' ? 'bottom' :
                sourceAnchor === 'bottom' ? 'top' :
                    sourceAnchor === 'left' ? 'right' : 'left'

        completeDrawingWire(newBlockId, targetAnchor)
        onClose()
    }

    return (
        <div
            className="fixed z-50 flex flex-col gap-2 p-2 bg-[#0F1012] border border-slate-800 rounded-xl shadow-2xl backdrop-blur-xl"
            style={{ left: x, top: y }}
        >
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-mono px-2 py-1">
                Quick Connect
            </div>
            <div className="grid grid-cols-2 gap-2 w-48">
                {QUICK_OPTIONS.map((opt) => (
                    <button
                        key={opt.type}
                        onClick={() => handleSelect(opt.type)}
                        className={`
                            flex flex-col items-center gap-1 p-2 rounded-lg border
                            bg-gradient-to-br ${opt.color} hover:brightness-125 transition-all
                            group
                        `}
                    >
                        <span className="text-xl group-hover:scale-110 transition-transform">{opt.icon}</span>
                        <span className="text-[10px] text-slate-300 font-medium">{opt.label}</span>
                    </button>
                ))}
            </div>
        </div>
    )
}
