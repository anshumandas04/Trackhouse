'use client'

import { useState } from 'react'
import DocumentDropzone from '@/components/upload/DocumentDropzone'
import { parseProjectDocument } from '@/app/actions/parse-document'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

export default function UploadPage() {
    const [step, setStep] = useState<'upload' | 'parsing' | 'review'>('upload')
    const [parsedData, setParsedData] = useState<any>(null)
    const [progress, setProgress] = useState(0)
    const router = useRouter()

    const handleUploadComplete = async (fileUrl: string, fileName: string) => {
        setStep('parsing')
        // Simulate progress for UX
        const interval = setInterval(() => {
            setProgress(prev => Math.min(prev + 10, 90))
        }, 500)

        try {
            // Call Server Action
            const result = await parseProjectDocument(fileUrl)

            clearInterval(interval)
            setProgress(100)
            setParsedData(result)
            setStep('review')
        } catch (error) {
            clearInterval(interval)
            console.error('Parsing failed', error)
            alert('Failed to parse document. Please try again.')
            setStep('upload')
        }
    }

    const handleGenerate = async () => {
        try {
            // TODO: Get real canvas ID. For now, fetch the first one or create one?
            // Let's assume we pass it or fetch it.
            // For this demo, let's fetch the most recent canvas or creating a new one on the fly is better?
            // Let's just create a new Canvas for the import!

            // Actually, let's mock the canvas ID or ask the user to select.
            // Simplified: create a new canvas "Imported Project"

            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            // Create Canvas
            const { data: canvas, error: canvasError } = await supabase
                .from('canvases')
                .insert({
                    name: `Imported Project ${new Date().toLocaleDateString()}`,
                    owner_id: user.id,
                    project_id: null // optional if schema allows
                })
                .select()
                .single()

            if (canvasError) throw canvasError

            // Generate Workflow
            const { generateProjectWorkflow } = await import('@/app/actions/generate-workflow')
            await generateProjectWorkflow(parsedData.tasks, canvas.id)

            router.push(`/canvas/${canvas.id}`)

        } catch (err) {
            console.error('Generation failed', err)
            // Fallback for demo if DB fails (e.g. migration not run)
            router.push('/dashboard')
        }
    }

    return (
        <div className="min-h-screen bg-[#0A0A0B] text-slate-200 font-sans p-8">
            <div className="max-w-2xl mx-auto space-y-8">
                {/* Header */}

                <div className="space-y-2">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                        AI Project Import
                    </h1>
                    <p className="text-slate-500">
                        Upload your PRD, Spec, or Notes. HeisenCore will generate the workflow.
                    </p>
                </div>

                {/* Steps */}
                <div className="relative">
                    {step === 'upload' && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <DocumentDropzone onUploadComplete={handleUploadComplete} />
                        </motion.div>
                    )}

                    {step === 'parsing' && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 flex flex-col items-center gap-6"
                        >
                            <div className="w-16 h-16 relative">
                                <div className="absolute inset-0 border-4 border-slate-800 rounded-full" />
                                <div
                                    className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"
                                />
                                <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-blue-400">
                                    AI
                                </div>
                            </div>
                            <div className="text-center space-y-2">
                                <h3 className="text-lg font-medium text-slate-200">Analyzing Document Structure...</h3>
                                <p className="text-sm text-slate-500">Extracting tasks, timelines, and dependencies</p>
                            </div>
                            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-blue-500"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 0.5 }}
                                />
                            </div>
                        </motion.div>
                    )}

                    {step === 'review' && parsedData && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="space-y-6"
                        >
                            <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-4 flex items-center gap-3">
                                <span className="text-xl">✨</span>
                                <div>
                                    <p className="font-medium text-emerald-400">Analysis Complete</p>
                                    <p className="text-xs text-emerald-500/80">
                                        Found {parsedData.tasks?.length || 0} tasks to import
                                    </p>
                                </div>
                            </div>

                            {/* Preview List */}
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {parsedData.tasks?.map((task: any, i: number) => (
                                    <div key={i} className="p-4 bg-slate-900/50 border border-slate-800 rounded-lg flex items-start gap-3">
                                        <div className="mt-1 w-2 h-2 rounded-full bg-blue-500" />
                                        <div className="flex-1">
                                            <div className="flex justify-between">
                                                <h4 className="font-medium text-slate-200">{task.title}</h4>
                                                <span className="text-xs font-mono text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
                                                    {task.difficulty}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                                <button
                                    onClick={() => setStep('upload')}
                                    className="px-4 py-2 text-sm text-slate-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleGenerate}
                                    className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg shadow-lg shadow-blue-500/20 transition-all"
                                >
                                    Generate Workflow
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    )
}
