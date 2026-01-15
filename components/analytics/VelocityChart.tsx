'use client'

import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { createClient } from '@/utils/supabase/client'

interface VelocityData {
    sprint: string
    completed: number
    planned: number
    hours: number
    points: number
}

interface VelocityChartProps {
    projectId?: string
}

export default function VelocityChart({ projectId }: VelocityChartProps) {
    const [data, setData] = useState<VelocityData[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchVelocity() {
            const supabase = createClient()
            setLoading(true)

            try {
                let query = supabase
                    .from('sprints')
                    .select(`
                        id,
                        name,
                        start_date,
                        end_date,
                        tasks!inner(
                            id,
                            status,
                            estimated_hours,
                            story_points
                        )
                    `)
                    .order('start_date', { ascending: true })

                if (projectId) {
                    query = query.eq('project_id', projectId)
                }

                const { data: sprints, error } = await query

                if (error) {
                    console.error('Error fetching velocity data:', error)
                    setLoading(false)
                    return
                }

                const velocityData: VelocityData[] = (sprints || []).map((sprint: any) => {
                    const tasks = sprint.tasks || []
                    const completed = tasks.filter((t: any) => t.status === 'done')
                    const completedPoints = completed.reduce((sum: number, t: any) => sum + (t.story_points || 0), 0)
                    const completedHours = completed.reduce((sum: number, t: any) => sum + (t.estimated_hours || 0), 0)

                    return {
                        sprint: sprint.name || `Sprint ${sprint.id.slice(0, 8)}`,
                        completed: completed.length,
                        planned: tasks.length,
                        hours: completedHours,
                        points: completedPoints
                    }
                })

                setData(velocityData)
            } catch (err) {
                console.error('Failed to fetch velocity:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchVelocity()
    }, [projectId])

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
                <p>No sprint data available. Create sprints and complete tasks to see velocity.</p>
            </div>
        )
    }

    return (
        <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-lg">
            <h2 className="text-2xl font-bold mb-4 text-slate-200">Team Velocity</h2>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis 
                        dataKey="sprint" 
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
                    <Line 
                        type="monotone" 
                        dataKey="completed" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        name="Completed Tasks"
                        dot={{ fill: '#3b82f6', r: 4 }}
                    />
                    <Line 
                        type="monotone" 
                        dataKey="planned" 
                        stroke="#8b5cf6" 
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        name="Planned Tasks"
                        dot={{ fill: '#8b5cf6', r: 4 }}
                    />
                    {data.some(d => d.points > 0) && (
                        <Line 
                            type="monotone" 
                            dataKey="points" 
                            stroke="#10b981" 
                            strokeWidth={2}
                            name="Story Points"
                            dot={{ fill: '#10b981', r: 4 }}
                        />
                    )}
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}

