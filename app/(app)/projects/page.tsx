import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function ProjectsPage() {
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()
    const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Error fetching projects:', error)
    }

    const isAdmin = profile.role === 'admin'

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Projects</h1>
                <div className="flex gap-4">
                    <Link href="/dashboard" className="text-blue-400 hover:underline">
                        ← Dashboard
                    </Link>
                    {isAdmin && (
                        <Link href="/projects/new" className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded">
                            + New Project
                        </Link>
                    )}
                </div>
            </div>

            {!projects || projects.length === 0 ? (
                <div className="text-gray-400 text-center py-10">
                    No projects yet. {isAdmin && 'Create your first project!'}
                </div>
            ) : (
                <div className="grid gap-4">
                    {projects.map((project) => (
                        <Link
                            key={project.id}
                            href={`/projects/${project.id}`}
                            className="block bg-slate-800 hover:bg-slate-700 p-6 rounded-lg border border-slate-700"
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-xl font-semibold">{project.name}</h2>
                                    <p className="text-gray-400 mt-2">{project.description || 'No description'}</p>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded ${project.status === 'active' ? 'bg-green-600' : 'bg-gray-600'}`}>
                                    {project.status}
                                </span>
                            </div>
                            <div className="text-xs text-gray-500 mt-4">
                                Created: {new Date(project.created_at).toLocaleDateString()}
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
