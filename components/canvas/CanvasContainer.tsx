'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useCanvasStore } from '@/lib/store/canvas-store'
import CanvasViewport from './CanvasViewport'
import CanvasSidebar from './CanvasSidebar'
import Inspector from './Inspector'
import type { Block } from '@/lib/hooks/use-blocks'
import type { Wire } from '@/lib/hooks/use-wires'
import HeisenHeader from '@/components/layout/HeisenHeader'

interface CanvasContainerProps {
    canvasId: string
    initialBlocks?: Block[]
    initialWires?: Wire[]
}

export default function CanvasContainer({ canvasId, initialBlocks = [], initialWires = [] }: CanvasContainerProps) {
    const initCanvas = useCanvasStore(state => state.initCanvas)
    const [isInspectorOpen, setIsInspectorOpen] = useState(true)

    // Initialize Store on Mount
    useEffect(() => {
        if (canvasId) {
            initCanvas(canvasId, { blocks: initialBlocks, wires: initialWires })
        }
    }, [canvasId, initCanvas, initialBlocks, initialWires])

    // Fetch latest data (Real-time sync to be added later, currently rely on page load or store actions)
    // HeisenCore requirement: "Canvas changes sync everywhere" -> Implies subscriptions.
    // We can add Supabase subscription here later.

    return (
        <div className="flex flex-col h-screen w-full bg-[#0A0A0B] overflow-hidden text-slate-200 font-sans">
            {/* Header */}
            <HeisenHeader />

            <div className="flex flex-1 relative overflow-hidden pt-14">
                {/* Left Sidebar (Palette) */}
                <div className="flex-none z-30 h-full">
                    <CanvasSidebar />
                </div>

                {/* Main Canvas Area */}
                <div className="flex-1 relative z-0 h-full">
                    <CanvasViewport canvasId={canvasId} />
                </div>

                {/* Right Inspector */}
                {isInspectorOpen && (
                    <div className="flex-none z-30 h-full border-l border-white/5 bg-[#0F1012]/80 backdrop-blur-xl w-80">
                        <Inspector onClose={() => setIsInspectorOpen(false)} />
                    </div>
                )}
            </div>
        </div>
    )
}
