import { createClient } from '@/utils/supabase/server'
import { getCurrentUserProfile } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import CanvasContainer from '@/components/canvas/CanvasContainer'

interface CanvasPageProps {
    params: Promise<{ id: string }>
}

export default async function CanvasPage({ params }: CanvasPageProps) {
    const { id: canvasId } = await params
    const profile = await getCurrentUserProfile()

    if (!profile) {
        return redirect('/login')
    }

    const supabase = await createClient()

    // Fetch canvas
    const { data: canvas, error: canvasError } = await supabase
        .from('canvases')
        .select('*, project:projects(id, name)')
        .eq('id', canvasId)
        .single()

    if (canvasError || !canvas) {
        return notFound()
    }

    // Fetch blocks for this canvas
    const { data: blocks } = await supabase
        .from('blocks')
        .select('*')
        .eq('canvas_id', canvasId)
        .order('created_at', { ascending: true })

    // Fetch wires for this canvas
    const { data: wires } = await supabase
        .from('wires')
        .select('*')
        .eq('canvas_id', canvasId)

    return (
        <div className="h-screen flex flex-col bg-slate-950">
            {/* Minimal header - back to project */}
            <div className="h-16 border-b border-slate-700/50 flex items-center px-4 bg-slate-900/50 backdrop-blur-xl">
                <Link
                    href={`/projects/${canvas.project?.id || ''}`}
                    className="text-slate-400 hover:text-white transition-colors flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    <span className="text-sm">{canvas.project?.name || 'Project'}</span>
                </Link>
                <div className="ml-4 pl-4 border-l border-slate-700/50">
                    <h1 className="text-white font-medium">{canvas.name}</h1>
                </div>
                <div className="flex-1" />
                <div className="text-xs text-slate-500">
                    Visual Planning Mode
                </div>
            </div>

            {/* Canvas Container */}
            <div className="flex-1 overflow-hidden">
                <CanvasContainer
                    canvasId={canvasId}
                    canvasName={canvas.name}
                    initialBlocks={blocks || []}
                    initialWires={wires || []}
                />
            </div>
        </div>
    )
}
