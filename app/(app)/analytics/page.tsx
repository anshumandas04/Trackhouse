'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import VelocityChart from '@/components/analytics/VelocityChart'
import { BurndownChart } from '@/components/analytics/BurndownChart'
import { CumulativeFlow } from '@/components/analytics/CumulativeFlow'
import { useRouter } from 'next/navigation'

export default function AnalyticsPage() {
    const [projects, setProjects] = useState<any[]>([])
    const [sprints, setSprints] = useState<any[]>([])
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
    const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()

    useEffect(() => {
        async function fetchData() {
            const supabase = createClient()
            setLoading(true)

            try {
                // Fetch projects
                const { data: projectsData, error: projectsError } = await supabase
                    .from('projects')
                    .select('id, name')
                    .order('name')

                if (projectsError) {
                    console.error('Error fetching projects:', projectsError)
                } else {
                    setProjects(projectsData || [])
                    if (projectsData && projectsData.length > 0 && !selectedProjectId) {
                        setSelectedProjectId(projectsData[0].id)
                    }
                }

                // Fetch sprints if project is selected
                if (selectedProjectId) {
                    const { data: sprintsData, error: sprintsError } = await supabase
                        .from('sprints')
                        .select('id, name, start_date, end_date, status')
                        .eq('project_id', selectedProjectId)
                        .order('start_date', { ascending: false })

                    if (sprintsError) {
                        console.error('Error fetching sprints:', sprintsError)
                    } else {
                        setSprints(sprintsData || [])
                        if (sprintsData && sprintsData.length > 0 && !selectedSprintId) {
                            setSelectedSprintId(sprintsData[0].id)
                        }
                    }
                }
            } catch (err) {
                console.error('Failed to fetch data:', err)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [selectedProjectId, selectedSprintId])

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#0C0C0C] text-[#E5E5E5] p-8 tactical-grid">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex items-end justify-between border-b border-[rgba(212,168,83,0.2)] pb-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 bg-[#D4A853] animate-pulse" />
                            <span className="text-[10px] font-mono text-[#D4A853] tracking-[0.2em] uppercase">
                                INTELLIGENCE BUREAU
                            </span>
                        </div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-[#D4A853] to-[#F59E0B] bg-clip-text text-transparent uppercase tracking-tight">
                            ANALYTICS & INSIGHTS
                        </h1>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex gap-4 items-end bg-[#0C0C0C] p-4 border border-[rgba(212,168,83,0.1)]">
                    <div className="flex-1">
                        <label className="block text-[10px] font-mono text-[#6B6B6B] mb-2 uppercase tracking-wider">
                            TARGET OPERATION (PROJECT)
                        </label>
                        <select
                            value={selectedProjectId || ''}
                            onChange={(e) => {
                                setSelectedProjectId(e.target.value)
                                setSelectedSprintId(null) // Reset sprint when project changes
                            }}
                            className="w-full px-4 py-2 bg-[#1E1E1E] border border-[rgba(212,168,83,0.2)] rounded-none text-[#E5E5E5] font-mono text-sm focus:outline-none focus:border-[#D4A853] uppercase"
                        >
                            <option value="">ALL OPERATIONS</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>
                                    {project.name.toUpperCase()}
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedProjectId && sprints.length > 0 && (
                        <div className="flex-1">
                            <label className="block text-[10px] font-mono text-[#6B6B6B] mb-2 uppercase tracking-wider">
                                CAMPAIGN PHASE (SPRINT)
                            </label>
                            <select
                                value={selectedSprintId || ''}
                                onChange={(e) => setSelectedSprintId(e.target.value)}
                                className="w-full px-4 py-2 bg-[#1E1E1E] border border-[rgba(212,168,83,0.2)] rounded-none text-[#E5E5E5] font-mono text-sm focus:outline-none focus:border-[#D4A853] uppercase"
                            >
                                <option value="">SELECT PHASE</option>
                                {sprints.map(sprint => (
                                    <option key={sprint.id} value={sprint.id}>
                                        {sprint.name.toUpperCase()} ({sprint.status.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Velocity Chart */}
                    <div className="lg:col-span-2">
                        <VelocityChart projectId={selectedProjectId || undefined} />
                    </div>

                    {/* Burndown Chart */}
                    {selectedSprintId && (
                        <div className="lg:col-span-2">
                            <BurndownChart sprintId={selectedSprintId} />
                        </div>
                    )}

                    {/* Cumulative Flow */}
                    <div className="lg:col-span-2">
                        <CumulativeFlow projectId={selectedProjectId || undefined} days={30} />
                    </div>
                </div>

                {/* Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="tactical-panel p-4 bg-[#0A0A0A]">
                        <h3 className="text-xs font-bold text-[#D4A853] uppercase mb-2">Velocity Tracking</h3>
                        <p className="text-[10px] text-[#6B6B6B] font-mono leading-relaxed">
                            MEASURES SQUADRON OUTPUT OVER TIME. TRACKS COMPLETED OBJECTIVES AND COMBAT EFFECTIVENESS RATINGS PER PHASE.
                        </p>
                    </div>
                    <div className="tactical-panel p-4 bg-[#0A0A0A]">
                        <h3 className="text-xs font-bold text-[#D4A853] uppercase mb-2">Burndown Chart</h3>
                        <p className="text-[10px] text-[#6B6B6B] font-mono leading-relaxed">
                            VISUALIZES REMAINING HOSTILES VS. IDEAL ELIMINATION CURVE. CRITICAL FOR MISSION DEADLINE ASSESSMENT.
                        </p>
                    </div>
                    <div className="tactical-panel p-4 bg-[#0A0A0A]">
                        <h3 className="text-xs font-bold text-[#D4A853] uppercase mb-2">Cumulative Flow</h3>
                        <p className="text-[10px] text-[#6B6B6B] font-mono leading-relaxed">
                            SHOWS FORCE DISTRIBUTION ACROSS THEATER STATUSES. IDENTIFIES SUPPLY LINE CHOKEPOINTS AND BOTTLENECKS.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

