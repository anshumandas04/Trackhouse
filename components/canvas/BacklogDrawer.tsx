'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { v4 as uuidv4 } from 'uuid'
import { motion } from 'framer-motion'
import { useCanvasStore } from '@/lib/store/canvas-store'
import type { Block } from '@/lib/hooks/use-blocks'

// Task Interface matching Supabase
interface Task {
    id: string
    title: string
    status: string
    priority: string
    project_id: string
}

export default function BacklogDrawer() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(false)
    const [isOpen, setIsOpen] = useState(false)

    // Store
    const blocks = useCanvasStore(state => state.blocks)
    const canvasId = useCanvasStore(state => state.canvasId)

    // Fetch tasks that are NOT on the canvas
    useEffect(() => {
        if (isOpen && canvasId) {
            fetchBacklog()
        }
    }, [isOpen, canvasId, blocks]) // Re-fetch if blocks change (dropped item)

    async function fetchBacklog() {
        setLoading(true)
        const supabase = createClient()

        // 1. Get Project ID from Canvas (assuming 1:1 for now or we query via join)
        // Ideally we need project_id. 
        // Let's assume we are in a project context. 
        // For now, fetch ALL tasks for the user's projects?
        // Or better, we need to know the current project_id.
        // The canvas store has canvasId, we might need project_id in store or fetch it.
        // Let's first get the canvas to find project_id

        const { data: canvas } = await supabase.from('canvases').select('project_id').eq('id', canvasId!).single()

        if (canvas) {
            // 2. Fetch Tasks
            const { data: allTasks } = await supabase
                .from('tasks')
                .select('id, title, status, priority, project_id')
                .eq('project_id', canvas.project_id)

            if (allTasks) {
                // 3. Filter out tasks that are already blocks
                const placedTaskIds = new Set(blocks.map(b => b.task_id).filter(Boolean))
                const unplaced = allTasks.filter(t => !placedTaskIds.has(t.id))
                setTasks(unplaced)
            }
        }
        setLoading(false)
    }

    function handleDragStart(e: React.DragEvent, task: Task) {
        e.dataTransfer.setData('application/react-dnd-type', 'existing_task')
        e.dataTransfer.setData('application/json-task', JSON.stringify(task))
        e.dataTransfer.effectAllowed = 'copy'
    }

    return (
        <div className="absolute left-full top-0 h-full flex transform transition-transform z-40">
            {/* Drawer Toggle */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="h-24 w-6 bg-slate-900 border-y border-r border-slate-700 rounded-r-lg flex items-center justify-center -ml-[1px] mt-20 hover:bg-slate-800 transition-colors"
                title="Toggle Backlog"
            >
                <div className="flex flex-col gap-1">
                    <span className="w-1 h-1 bg-slate-400 rounded-full" />
                    <span className="w-1 h-1 bg-slate-400 rounded-full" />
                    <span className="w-1 h-1 bg-slate-400 rounded-full" />
                </div>
            </button>

            {/* Drawer Content */}
            <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: isOpen ? 280 : 0, opacity: isOpen ? 1 : 0 }}
                className="bg-[#0F1012] border-r border-slate-800 overflow-hidden flex flex-col h-full shadow-2xl"
            >
                <div className="p-4 border-b border-slate-800 flex items-center justify-between min-w-[280px]">
                    <h3 className="text-sm font-semibold text-slate-200">Backlog</h3>
                    <span className="text-xs text-slate-500">{tasks.length} items</span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 min-w-[280px]">
                    {loading ? (
                        <div className="text-xs text-slate-500 text-center py-4">Loading...</div>
                    ) : tasks.length === 0 ? (
                        <div className="text-xs text-slate-500 text-center py-10 border border-dashed border-slate-800 rounded">
                            No unplaced tasks
                        </div>
                    ) : (
                        tasks.map(task => (
                            <div
                                key={task.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, task)}
                                className="p-3 bg-slate-900/50 border border-slate-800 hover:border-blue-500/50 rounded-lg cursor-grab active:cursor-grabbing group transition-all"
                            >
                                <div className="flex items-start gap-2">
                                    <span className="mt-0.5 text-xs">🟦</span>
                                    <div>
                                        <p className="text-sm text-slate-300 font-medium leading-tight group-hover:text-blue-300 transition-colors">{task.title}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-[10px] uppercase font-mono bg-slate-800 text-slate-400 px-1 rounded">{task.status}</span>
                                            <span className="text-[10px] text-slate-600 font-mono">{task.priority}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </motion.div>
        </div>
    )
}
