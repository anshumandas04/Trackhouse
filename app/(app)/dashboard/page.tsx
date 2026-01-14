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
        <div className="p-8">
            {/* Welcome Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">
                    Welcome back, {profile.full_name || profile.email.split('@')[0]}!
                </h1>
                <p className="text-slate-400 mt-2">Here's what's happening with your projects.</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <Card className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 border-blue-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-blue-300">Active Projects</p>
                            <p className="text-3xl font-bold text-white mt-1">{projects.length}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                            <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 border-purple-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-purple-300">My Open Tasks</p>
                            <p className="text-3xl font-bold text-white mt-1">{myTasks.length}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                            <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-amber-600/20 to-amber-800/20 border-amber-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-amber-300">Due Today</p>
                            <p className="text-3xl font-bold text-white mt-1">{tasksDueToday}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                            <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-600/20 to-emerald-800/20 border-emerald-500/20">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-emerald-300">Active Sprints</p>
                            <p className="text-3xl font-bold text-white mt-1">{activeSprints.length}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                            <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                    </div>
                </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* My Tasks */}
                <div className="lg:col-span-2">
                    <Card padding="none">
                        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
                            <h2 className="font-semibold text-white">My Tasks</h2>
                            <Link href="/projects" className="text-sm text-blue-400 hover:underline">
                                View All
                            </Link>
                        </div>
                        {myTasks.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                                No open tasks assigned to you
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-700/30">
                                {myTasks.slice(0, 5).map((task) => (
                                    <Link
                                        key={task.id}
                                        href={`/projects/${task.project_id}/tasks/${task.id}`}
                                        className="flex items-center justify-between p-4 hover:bg-slate-800/30 transition-colors"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-white truncate">{task.title}</p>
                                            {task.due_date && (
                                                <p className="text-xs text-slate-400 mt-1">
                                                    Due: {new Date(task.due_date).toLocaleDateString()}
                                                </p>
                                            )}
                                        </div>
                                        <StatusBadge status={task.status} />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>

                {/* Quick Actions */}
                <div className="space-y-6">
                    <Card>
                        <h2 className="font-semibold text-white mb-4">Quick Actions</h2>
                        <div className="space-y-2">
                            <Link href="/projects" className="block">
                                <Button variant="secondary" className="w-full justify-start">
                                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                    </svg>
                                    View Projects
                                </Button>
                            </Link>
                            {isAdmin && (
                                <Link href="/projects/new" className="block">
                                    <Button className="w-full justify-start">
                                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        New Project
                                    </Button>
                                </Link>
                            )}
                        </div>
                    </Card>

                    {/* Active Sprints */}
                    <Card>
                        <h2 className="font-semibold text-white mb-4">Active Sprints</h2>
                        {activeSprints.length === 0 ? (
                            <p className="text-sm text-slate-400">No active sprints</p>
                        ) : (
                            <div className="space-y-3">
                                {activeSprints.map((sprint) => (
                                    <div key={sprint.id} className="p-3 rounded-lg bg-slate-800/50">
                                        <p className="text-sm font-medium text-white">{sprint.name}</p>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    )
}
