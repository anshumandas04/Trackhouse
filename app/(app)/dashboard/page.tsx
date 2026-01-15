import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'

export default async function DashboardPage() {
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()
    const isAdmin = profile.role === 'admin'

    // Fetch summary data
    const [projectsRes, tasksRes, sprintsRes] = await Promise.all([
        supabase.from('projects').select('id, name, status').eq('status', 'active').limit(5),
        supabase.from('tasks').select('id, title, status, priority, due_date, project_id').eq('assignee_id', profile.id).neq('status', 'done').limit(10),
        supabase.from('sprints').select('id, name, status, start_date, end_date').eq('status', 'active').limit(3),
    ])

    const projects = projectsRes.data || []
    const myTasks = tasksRes.data || []
    const activeSprints = sprintsRes.data || []

    // Count tasks due today
    const today = new Date().toISOString().split('T')[0]
    const tasksDueToday = myTasks.filter(t => t.due_date?.startsWith(today)).length

    return (
        <div className="p-8 min-h-screen bg-[#0C0C0C] tactical-grid">
            {/* Welcome Header */}
            <div className="mb-8 flex items-end justify-between border-b border-[rgba(212,168,83,0.2)] pb-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 bg-[#D4A853] animate-pulse" />
                        <span className="text-[10px] font-mono text-[#D4A853] tracking-[0.2em] uppercase">
                            COMMAND CENTER
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold text-[#E5E5E5] tracking-tight uppercase">
                        {profile.full_name || profile.email.split('@')[0]}
                    </h1>
                </div>
                <div className="text-right">
                    <p className="text-[10px] font-mono text-[#6B6B6B] tracking-wider uppercase">
                        LOCAL TIME
                    </p>
                    <p className="text-xl font-mono text-[#4ADE80]">
                        {new Date().toLocaleTimeString('en-US', { hour12: false })}
                    </p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {/* Active Projects */}
                <div className="tactical-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <svg className="w-16 h-16 text-[#3B82F6]" fill="currentColor" viewBox="0 0 24 24"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" /></svg>
                    </div>
                    <p className="data-label text-[#3B82F6] mb-1">ACTIVE OPS</p>
                    <p className="text-3xl font-bold text-[#E5E5E5] font-mono">{projects.length}</p>
                    <div className="mt-2 text-[10px] font-mono text-[#6B6B6B] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-[#3B82F6] rounded-full" />
                        <span>OPERATIONAL</span>
                    </div>
                </div>

                {/* Open Tasks */}
                <div className="tactical-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <svg className="w-16 h-16 text-[#A855F7]" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" /></svg>
                    </div>
                    <p className="data-label text-[#A855F7] mb-1">ASSIGNED OBJECTIVES</p>
                    <p className="text-3xl font-bold text-[#E5E5E5] font-mono">{myTasks.length}</p>
                    <div className="mt-2 text-[10px] font-mono text-[#6B6B6B] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-[#A855F7] rounded-full" />
                        <span>PENDING</span>
                    </div>
                </div>

                {/* Due Today */}
                <div className="tactical-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <svg className="w-16 h-16 text-[#F59E0B]" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" /></svg>
                    </div>
                    <p className="data-label text-[#F59E0B] mb-1">CRITICAL DEADLINES</p>
                    <p className="text-3xl font-bold text-[#E5E5E5] font-mono">{tasksDueToday}</p>
                    <div className="mt-2 text-[10px] font-mono text-[#F59E0B] flex items-center gap-1 animate-pulse">
                        <span className="w-1.5 h-1.5 bg-[#F59E0B] rounded-full" />
                        <span>IMMEDIATE ACTION</span>
                    </div>
                </div>

                {/* Active Sprints */}
                <div className="tactical-panel p-4 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <svg className="w-16 h-16 text-[#4ADE80]" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                    <p className="data-label text-[#4ADE80] mb-1">ACTIVE CAMPAIGNS</p>
                    <p className="text-3xl font-bold text-[#E5E5E5] font-mono">{activeSprints.length}</p>
                    <div className="mt-2 text-[10px] font-mono text-[#6B6B6B] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-[#4ADE80] rounded-full" />
                        <span>IN PROGRESS</span>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* My Tasks */}
                <div className="lg:col-span-2">
                    <div className="tactical-panel h-full flex flex-col">
                        <div className="p-4 border-b border-[rgba(212,168,83,0.15)] flex items-center justify-between bg-[rgba(212,168,83,0.02)]">
                            <h2 className="text-[#D4A853] font-mono text-xs tracking-widest uppercase flex items-center gap-2">
                                <span className="text-lg">◈</span> OBJECTIVE LIST
                            </h2>
                            <Link href="/projects" className="text-[10px] font-mono text-[#6B6B6B] hover:text-[#D4A853] hover:underline uppercase tracking-wider">
                                View All Ops
                            </Link>
                        </div>
                        {myTasks.length === 0 ? (
                            <div className="p-8 text-center text-[#6B6B6B] font-mono text-xs tracking-wider">
                                NO ACTIVE OBJECTIVES ASSIGNED
                            </div>
                        ) : (
                            <div className="divide-y divide-[rgba(212,168,83,0.1)]">
                                {myTasks.slice(0, 5).map((task) => (
                                    <Link
                                        key={task.id}
                                        href={`/projects/${task.project_id}/tasks/${task.id}`}
                                        className="flex items-center justify-between p-4 hover:bg-[rgba(212,168,83,0.05)] transition-colors group"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[8px] font-mono text-[#D4A853] bg-[#D4A853]/10 px-1 border border-[#D4A853]/20">
                                                    TSK-{task.id.slice(0, 4)}
                                                </span>
                                                <p className="text-sm font-medium text-[#E5E5E5] truncate font-mono group-hover:text-[#D4A853] transition-colors">
                                                    {task.title}
                                                </p>
                                            </div>
                                            {task.due_date && (
                                                <p className="text-[10px] text-[#6B6B6B] mt-1 font-mono pl-14">
                                                    ETA: {new Date(task.due_date).toLocaleDateString().toUpperCase()}
                                                </p>
                                            )}
                                        </div>
                                        <StatusBadge status={task.status} />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="space-y-6">
                    <div className="tactical-panel p-4">
                        <h2 className="text-[#D4A853] font-mono text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                            <span className="text-lg">⌘</span> QUICK ACTIONS
                        </h2>
                        <div className="space-y-2">
                            {/* Canvas / Battlefield Button */}
                            <Link href="/upload" className="block">
                                <Button className="w-full justify-start bg-gradient-to-r from-[#D4A853]/20 to-[#D4A853]/10 border-[#D4A853]/50 text-[#D4A853] hover:border-[#D4A853] hover:shadow-[0_0_15px_rgba(212,168,83,0.2)] tactical-button">
                                    <span className="mr-2">🤖</span>
                                    AI INTEL UPLOAD
                                </Button>
                            </Link>

                            <Link href="/projects" className="block">
                                <Button variant="secondary" className="w-full justify-start tactical-button text-[#6B6B6B] border-[rgba(212,168,83,0.2)] hover:text-[#E5E5E5]">
                                    <span className="mr-2">📂</span>
                                    VIEW OPERATIONS
                                </Button>
                            </Link>

                            {isAdmin && (
                                <Link href="/projects/new" className="block">
                                    <Button className="w-full justify-start tactical-button text-[#6B6B6B] border-[rgba(212,168,83,0.2)] hover:text-[#E5E5E5]">
                                        <span className="mr-2">✚</span>
                                        NEW OPERATION
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Active Sprints */}
                    <div className="tactical-panel p-4">
                        <h2 className="text-[#4ADE80] font-mono text-xs tracking-widest uppercase mb-4 flex items-center gap-2">
                            <span className="text-lg">⟳</span> ACTIVE SPRINTS
                        </h2>
                        {activeSprints.length === 0 ? (
                            <p className="text-[10px] text-[#6B6B6B] font-mono tracking-wider">NO ACTIVE CAMPAIGNS</p>
                        ) : (
                            <div className="space-y-3">
                                {activeSprints.map((sprint) => (
                                    <div key={sprint.id} className="p-3 bg-[#0A0A0A] border border-[rgba(74,222,128,0.2)] border-l-2 border-l-[#4ADE80]">
                                        <p className="text-xs font-mono font-bold text-[#E5E5E5] uppercase">{sprint.name}</p>
                                        <p className="text-[9px] text-[#4ADE80] mt-1 font-mono tracking-wider">
                                            {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
