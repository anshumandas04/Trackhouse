'use client'

import { createClient } from '@/utils/supabase/client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Task {
    id: string
    title: string
    status: string
    priority: string
    due_date: string | null
    assignee?: {
        email: string
        full_name: string | null
    } | null
}

interface KanbanBoardProps {
    projectId: string
    sprintId: string
    initialTasks: Task[]
}

const STATUSES = ['todo', 'in_progress', 'review', 'done'] as const
type Status = typeof STATUSES[number]

const STATUS_LABELS: Record<Status, string> = {
    todo: 'To Do',
    in_progress: 'In Progress',
    review: 'Review',
    done: 'Done',
}

const STATUS_COLORS: Record<Status, string> = {
    todo: 'border-gray-500',
    in_progress: 'border-blue-500',
    review: 'border-yellow-500',
    done: 'border-green-500',
}

const PRIORITY_COLORS: Record<string, string> = {
    low: 'bg-gray-600',
    medium: 'bg-blue-600',
    high: 'bg-orange-600',
    urgent: 'bg-red-600',
}

export default function KanbanBoard({ projectId, sprintId, initialTasks }: KanbanBoardProps) {
    const [tasks, setTasks] = useState<Task[]>(initialTasks)
    const [draggedTask, setDraggedTask] = useState<Task | null>(null)
    const [updating, setUpdating] = useState<string | null>(null)

    const supabase = createClient()

    // Group tasks by status
    const tasksByStatus = STATUSES.reduce((acc, status) => {
        acc[status] = tasks.filter(t => t.status === status)
        return acc
    }, {} as Record<Status, Task[]>)

    useEffect(() => {
        // Subscribe to realtime task updates for this sprint
        const channel = supabase
            .channel(`sprint-tasks-${sprintId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'tasks',
                    filter: `sprint_id=eq.${sprintId}`,
                },
                async () => {
                    // Refetch tasks on any change
                    const { data } = await supabase
                        .from('tasks')
                        .select(`
              id, title, status, priority, due_date,
              assignee:profiles!tasks_assignee_id_fkey(email, full_name)
            `)
                        .eq('sprint_id', sprintId)
                        .order('created_at', { ascending: false })

                    if (data) {
                        setTasks(data as unknown as Task[])
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [sprintId])

    async function handleDrop(e: React.DragEvent, newStatus: Status) {
        e.preventDefault()
        if (!draggedTask || draggedTask.status === newStatus) {
            setDraggedTask(null)
            return
        }

        // Optimistic update
        setTasks(prev =>
            prev.map(t =>
                t.id === draggedTask.id ? { ...t, status: newStatus } : t
            )
        )
        setUpdating(draggedTask.id)

        const { error } = await supabase
            .from('tasks')
            .update({ status: newStatus, updated_at: new Date().toISOString() })
            .eq('id', draggedTask.id)

        if (error) {
            console.error('Error updating task status:', error)
            // Revert on error
            setTasks(prev =>
                prev.map(t =>
                    t.id === draggedTask.id ? { ...t, status: draggedTask.status } : t
                )
            )
            alert('Failed to update task status')
        }

        setUpdating(null)
        setDraggedTask(null)
    }

    function handleDragStart(task: Task) {
        setDraggedTask(task)
    }

    function handleDragOver(e: React.DragEvent) {
        e.preventDefault()
    }

    return (
        <div className="grid grid-cols-4 gap-4 pb-20 overflow-x-auto">
            {STATUSES.map((status) => (
                <div
                    key={status}
                    className="bg-[#0A0A0B]/50 border border-[#333] rounded-sm p-3"
                    onDrop={(e) => handleDrop(e, status)}
                    onDragOver={handleDragOver}
                >
                    {/* Header */}
                    <div className={`mb-4 pb-2 border-b-2 flex justify-between items-end ${STATUS_COLORS[status]}`}>
                        <h3 className="font-mono text-xs uppercase tracking-widest text-slate-400">
                            {STATUS_LABELS[status]}
                        </h3>
                        <span className="bg-[#1A1A1A] text-slate-500 text-[10px] px-1.5 py-0.5 rounded border border-[#333] font-mono">
                            {tasksByStatus[status].length}
                        </span>
                    </div>

                    <div className="space-y-3 min-h-[200px]">
                        {tasksByStatus[status].map((task) => (
                            <div
                                key={task.id}
                                draggable
                                onDragStart={() => handleDragStart(task)}
                                className={`
                                    group relative bg-[#121212] hover:bg-[#171717] border border-[#333] hover:border-[#555] 
                                    p-3 rounded-sm cursor-grab active:cursor-grabbing transition-all duration-200
                                    ${updating === task.id ? 'opacity-50 ring-1 ring-blue-500' : ''} 
                                    ${draggedTask?.id === task.id ? 'opacity-20' : ''}
                                `}
                            >
                                {/* Left Status Indicator Strip */}
                                <div className={`absolute left-0 top-0 bottom-0 w-[2px] rounded-l-sm ${PRIORITY_COLORS[task.priority]?.replace('bg-', 'bg-') || 'bg-gray-600'}`} />

                                <Link
                                    href={`/projects/${projectId}/tasks/${task.id}`}
                                    className="block pl-2" // Add padding left for strip
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="text-xs text-slate-500 font-mono mb-1 flex justify-between">
                                        <span>TSK-{task.id.slice(0, 4)}</span>
                                        {task.due_date && (
                                            <span>
                                                {new Date(task.due_date).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}
                                            </span>
                                        )}
                                    </div>

                                    <div className="text-sm font-medium text-slate-200 group-hover:text-[#D4A853] transition-colors line-clamp-2">
                                        {task.title}
                                    </div>

                                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#222]">
                                        <div className="flex items-center gap-1.5">
                                            {/* Priority Dot */}
                                            <div className={`w-1.5 h-1.5 rounded-full ${PRIORITY_COLORS[task.priority] || 'bg-gray-600'}`} />
                                            <span className="text-[10px] uppercase tracking-wide text-slate-500">
                                                {task.priority}
                                            </span>
                                        </div>

                                        {task.assignee && (
                                            <span className="text-[10px] font-mono text-slate-500 bg-[#1A1A1A] px-1.5 py-0.5 rounded border border-[#2A2A2A]">
                                                {task.assignee.full_name || task.assignee.email.split('@')[0]}
                                            </span>
                                        )}
                                    </div>
                                </Link>
                            </div>
                        ))}
                        {tasksByStatus[status].length === 0 && (
                            <div className="h-full flex items-center justify-center border-2 border-dashed border-[#222] rounded-sm m-2 opacity-50">
                                <p className="text-[#333] text-[10px] uppercase tracking-widest py-8">No Intel</p>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}
