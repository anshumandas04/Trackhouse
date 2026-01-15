'use client'

import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { createClient } from '@/utils/supabase/client'
import { format, startOfDay, subDays, eachDayOfInterval } from 'date-fns'

interface FlowData {
    date: string
    todo: number
    in_progress: number
    review: number
    done: number
}

interface CumulativeFlowProps {
    projectId?: string
    days?: number
}

export function CumulativeFlow({ projectId, days = 30 }: CumulativeFlowProps) {
    const [data, setData] = useState<FlowData[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchFlowData() {
            const supabase = createClient()
            setLoading(true)

            try {
                // Get all tasks for the project
                let query = supabase
                    .from('tasks')
                    .select('id, status, created_at, updated_at, completed_at')

                if (projectId) {
                    query = query.eq('project_id', projectId)
                }

                const { data: tasks, error } = await query

                if (error) {
                    // Only log actual errors, not empty query results
                    if (error.message) {
                        console.error('Error fetching flow data:', error.message)
                    }
                    setLoading(false)
                    return
                }

                // Generate date range
                const endDate = startOfDay(new Date())
                const startDate = subDays(endDate, days)
                const dateRange = eachDayOfInterval({ start: startDate, end: endDate })

                // Build cumulative flow data
                const flowData: FlowData[] = dateRange.map(date => {
                    const dateStr = format(date, 'yyyy-MM-dd')
                    const dateStart = startOfDay(date)

                    // Count tasks in each status up to this date
                    const statusCounts = {
                        todo: 0,
                        in_progress: 0,
                        review: 0,
                        done: 0
                    }

                    tasks?.forEach((task: any) => {
                        // Determine status at this point in time
                        let statusAtDate = task.status

                        // If task was completed, check if it was done by this date
                        if (task.completed_at && new Date(task.completed_at) <= dateStart) {
                            statusAtDate = 'done'
                        } else if (task.updated_at && new Date(task.updated_at) <= dateStart) {
                            // Use the status from updated_at if available
                            statusAtDate = task.status
                        } else if (new Date(task.created_at) > dateStart) {
                            // Task didn't exist yet
                            return
                        }

                        // Map status to our keys
                        if (statusAtDate === 'todo') statusCounts.todo++
                        else if (statusAtDate === 'in_progress') statusCounts.in_progress++
                        else if (statusAtDate === 'review') statusCounts.review++
                        else if (statusAtDate === 'done') statusCounts.done++
                    })

                    return {
                        date: format(date, 'MMM dd'),
                        todo: statusCounts.todo,
                        in_progress: statusCounts.in_progress,
                        review: statusCounts.review,
                        done: statusCounts.done
                    }
                })

                setData(flowData)
            } catch (err) {
                console.error('Failed to fetch flow data:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchFlowData()
    }, [projectId, days])

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    if (data.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 text-slate-500">
                <p>No flow data available. Tasks will appear here as they move through statuses.</p>
            </div>
        )
    }

    return (
        <div className="tactical-panel p-6 bg-[#0C0C0C]">
            <h2 className="text-[#D4A853] font-mono text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                <span className="text-lg">📊</span> CUMULATIVE FLOW
            </h2>
            <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={data}>
                    <CartesianGrid strokeDasharray="2 4" stroke="rgba(212,168,83,0.1)" />
                    <XAxis
                        dataKey="date"
                        stroke="#6B6B6B"
                        style={{ fontSize: '10px', fontFamily: 'Geist Mono, monospace' }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        tick={{ fill: '#6B6B6B' }}
                    />
                    <YAxis
                        stroke="#6B6B6B"
                        style={{ fontSize: '10px', fontFamily: 'Geist Mono, monospace' }}
                        tick={{ fill: '#6B6B6B' }}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#0C0C0C',
                            border: '1px solid rgba(212,168,83,0.3)',
                            borderRadius: '0px',
                            color: '#E5E5E5',
                            fontFamily: 'Geist Mono, monospace',
                            fontSize: '11px',
                            boxShadow: '0 0 20px rgba(0,0,0,0.8)'
                        }}
                    />
                    <Legend
                        wrapperStyle={{ fontSize: '11px', fontFamily: 'Geist Mono, monospace', paddingTop: '20px' }}
                    />
                    <Area
                        type="monotone"
                        dataKey="done"
                        stackId="1"
                        fill="rgba(74,222,128,0.2)"
                        stroke="#4ADE80"
                        strokeWidth={2}
                        name="COMPLETED"
                    />
                    <Area
                        type="monotone"
                        dataKey="review"
                        stackId="1"
                        fill="rgba(212,168,83,0.2)"
                        stroke="#D4A853"
                        strokeWidth={2}
                        name="REVIEW"
                    />
                    <Area
                        type="monotone"
                        dataKey="in_progress"
                        stackId="1"
                        fill="rgba(59,130,246,0.2)"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        name="IN PROGRESS"
                    />
                    <Area
                        type="monotone"
                        dataKey="todo"
                        stackId="1"
                        fill="rgba(107,114,128,0.2)"
                        stroke="#6B7280"
                        strokeWidth={2}
                        name="PENDING"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}
