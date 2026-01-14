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
        <div className="grid grid-cols-4 gap-4">
            {STATUSES.map((status) => (
                <div
                    key={status}
                    className={`bg-slate-800 rounded-lg p-4 border-t-4 ${STATUS_COLORS[status]}`}
                    onDrop={(e) => handleDrop(e, status)}
                    onDragOver={handleDragOver}
                >
                    <h3 className="font-semibold mb-3 flex justify-between">
                        <span>{STATUS_LABELS[status]}</span>
                        <span className="text-gray-400">{tasksByStatus[status].length}</span>
                    </h3>
                    <div className="space-y-2 min-h-[100px]">
                        {tasksByStatus[status].map((task) => (
                            <div
                                key={task.id}
                                draggable
                                onDragStart={() => handleDragStart(task)}
                                className={`bg-slate-700 hover:bg-slate-600 p-3 rounded cursor-grab active:cursor-grabbing ${updating === task.id ? 'opacity-50' : ''
                                    } ${draggedTask?.id === task.id ? 'opacity-30' : ''}`}
                            >
                                <Link
                                    href={`/projects/${projectId}/tasks/${task.id}`}
                                    className="block"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="font-medium text-sm">{task.title}</div>
                                    <div className="flex justify-between items-center mt-2">
                                        <span className={`text-xs px-1.5 py-0.5 rounded ${PRIORITY_COLORS[task.priority] || 'bg-gray-600'}`}>
                                            {task.priority}
                                        </span>
                                        {task.assignee && (
                                            <span className="text-xs text-gray-400 truncate max-w-[80px]">
                                                {task.assignee.full_name || task.assignee.email.split('@')[0]}
                                            </span>
                                        )}
                                    </div>
                                    {task.due_date && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            Due: {new Date(task.due_date).toLocaleDateString()}
                                        </div>
                                    )}
                                </Link>
                            </div>
                        ))}
                        {tasksByStatus[status].length === 0 && (
                            <p className="text-gray-500 text-sm text-center py-4">Drop tasks here</p>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}
