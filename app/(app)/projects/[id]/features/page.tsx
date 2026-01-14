import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { deleteFeature } from './actions'
import DeleteButton from '@/components/forms/DeleteButton'

interface FeaturesPageProps {
    params: Promise<{ id: string }>
}

export default async function FeaturesPage({ params }: FeaturesPageProps) {
    const { id: projectId } = await params
    const profile = await getCurrentUserProfile()
    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    const { data: project } = await supabase
        .from('projects')
        .select('name')
        .eq('id', projectId)
        .single()

    const { data: features } = await supabase
        .from('features')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })

    const isAdmin = profile.role === 'admin'

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <Link href={`/projects/${projectId}`} className="text-blue-400 hover:underline text-sm">
                        ← Back to {project?.name || 'Project'}
                    </Link>
                    <h1 className="text-3xl font-bold mt-2">Features</h1>
                </div>
                {isAdmin && (
                    <Link
                        href={`/projects/${projectId}/features/new`}
                        className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded"
                    >
                        + New Feature
                    </Link>
                )}
            </div>

            {!features || features.length === 0 ? (
                <div className="text-gray-400 text-center py-10">
                    No features yet. {isAdmin && 'Create your first feature!'}
                </div>
            ) : (
                <div className="grid gap-4">
                    {features.map((feature) => (
                        <div
                            key={feature.id}
                            className="bg-slate-800 p-6 rounded-lg border border-slate-700"
                        >
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-xl font-semibold">{feature.title}</h2>
                                    <p className="text-gray-400 mt-2">{feature.description || 'No description'}</p>
                                </div>
                                <div className="flex gap-2 items-center">
                                    <span className={`text-xs px-2 py-1 rounded ${feature.status === 'open' ? 'bg-blue-600' : 'bg-gray-600'}`}>
                                        {feature.status}
                                    </span>
                                    {isAdmin && (
                                        <>
                                            <Link
                                                href={`/projects/${projectId}/features/${feature.id}/edit`}
                                                className="text-blue-400 hover:underline text-sm"
                                            >
                                                Edit
                                            </Link>
                                            <DeleteButton action={deleteFeature.bind(null, projectId, feature.id)} itemName="feature" />
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
