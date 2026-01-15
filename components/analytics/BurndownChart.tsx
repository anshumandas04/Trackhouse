'use client'

import { useEffect, useState } from 'react'
import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { createClient } from '@/utils/supabase/client'
import { differenceInDays, addDays, format } from 'date-fns'

interface BurndownData {
    date: string
    remaining: number
    ideal: number
}

interface BurndownChartProps {
    sprintId: string
}

export function BurndownChart({ sprintId }: BurndownChartProps) {
    const [data, setData] = useState<BurndownData[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchBurndown() {
            const supabase = createClient()
            setLoading(true)

            try {
                // Get sprint details
                const { data: sprint, error: sprintError } = await supabase
                    .from('sprints')
                    .select('start_date, end_date, tasks(*)')
                    .eq('id', sprintId)
                    .single()

                if (sprintError || !sprint) {
                    console.error('Error fetching sprint:', sprintError)
                    setLoading(false)
                    return
                }

                const tasks = sprint.tasks || []
                const totalPoints = tasks.reduce((sum: number, t: any) => sum + (t.story_points || 0), 0)
                
                if (totalPoints === 0) {
                    // Fallback to task count if no story points
                    const totalTasks = tasks.length
                    const days = differenceInDays(new Date(sprint.end_date), new Date(sprint.start_date))
                    const idealRate = totalTasks / Math.max(days, 1)

                    const dailyData: BurndownData[] = []
                    for (let i = 0; i <= days; i++) {
                        const date = addDays(new Date(sprint.start_date), i)
                        const completed = tasks.filter((t: any) => 
                            t.completed_at && new Date(t.completed_at) <= date
                        ).length

                        dailyData.push({
                            date: format(date, 'MMM dd'),
                            remaining: totalTasks - completed,
                            ideal: Math.max(0, totalTasks - (idealRate * i))
                        })
                    }
                    setData(dailyData)
                } else {
                    // Use story points
                    const days = differenceInDays(new Date(sprint.end_date), new Date(sprint.start_date))
                    const idealRate = totalPoints / Math.max(days, 1)

                    const dailyData: BurndownData[] = []
                    for (let i = 0; i <= days; i++) {
                        const date = addDays(new Date(sprint.start_date), i)
                        const completed = tasks
                            .filter((t: any) => t.completed_at && new Date(t.completed_at) <= date)
                            .reduce((sum: number, t: any) => sum + (t.story_points || 0), 0)

                        dailyData.push({
                            date: format(date, 'MMM dd'),
                            remaining: totalPoints - completed,
                            ideal: Math.max(0, totalPoints - (idealRate * i))
                        })
                    }
                    setData(dailyData)
                }
            } catch (err) {
                console.error('Failed to fetch burndown:', err)
            } finally {
                setLoading(false)
            }
        }

        if (sprintId) {
            fetchBurndown()
        }
    }, [sprintId])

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
                <p>No burndown data available for this sprint.</p>
            </div>
        )
    }

    return (
        <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-lg">
            <h2 className="text-2xl font-bold mb-4 text-slate-200">Sprint Burndown</h2>
            <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis 
                        dataKey="date" 
                        stroke="#94a3b8"
                        style={{ fontSize: '12px' }}
                    />
                    <YAxis 
                        stroke="#94a3b8"
                        style={{ fontSize: '12px' }}
                    />
                    <Tooltip 
                        contentStyle={{ 
                            backgroundColor: '#1e293b', 
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            color: '#e2e8f0'
                        }}
                    />
                    <Legend />
                    <Area 
                        type="monotone" 
                        dataKey="remaining" 
                        fill="#3b82f6" 
                        fillOpacity={0.3}
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        name="Remaining Work"
                    />
                    <Line 
                        type="monotone" 
                        dataKey="ideal" 
                        stroke="#ef4444" 
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Ideal Burndown"
                        dot={false}
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    )
}

