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
        const interval = setInterval(() => {
            setProgress(prev => Math.min(prev + 10, 90))
        }, 500)

        try {
            const result = await parseProjectDocument(fileUrl)
            clearInterval(interval)
            setProgress(100)
            setParsedData(result)
            setStep('review')
        } catch (error) {
            clearInterval(interval)
            console.error('Parsing failed', error)
            alert('Intel extraction failed. Retry transmission.')
            setStep('upload')
        }
    }

    const handleGenerate = async () => {
        try {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: canvas, error: canvasError } = await supabase
                .from('canvases')
                .insert({
                    name: `OPERATION ${new Date().toLocaleDateString().replace(/\//g, '-')}`,
                    owner_id: user.id,
                    project_id: null
                })
                .select()
                .single()

            if (canvasError) throw canvasError

            const { generateProjectWorkflow } = await import('@/app/actions/generate-workflow')
            await generateProjectWorkflow(parsedData.tasks, canvas.id)

            router.push(`/canvas/${canvas.id}`)
        } catch (err) {
            console.error('Generation failed', err)
            router.push('/dashboard')
        }
    }

    return (
        <div className="min-h-screen bg-[#0A0A0A] text-[#E5E5E5] font-mono p-8 tactical-grid">
            <div className="max-w-2xl mx-auto space-y-8">
                {/* === HEADER === */}
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-[#D4A853] to-[#8B6914] flex items-center justify-center">
                            <span className="text-lg">🤖</span>
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-[0.15em] text-[#D4A853] uppercase">
                                AI INTEL UPLOAD
                            </h1>
                            <p className="text-[10px] text-[#6B6B6B] tracking-[0.2em] uppercase">
                                DOCUMENT EXTRACTION & ANALYSIS SYSTEM
                            </p>
                        </div>
                    </div>
                    <div className="h-px bg-gradient-to-r from-[#D4A853]/50 via-[#D4A853]/20 to-transparent" />
                </div>

                {/* === STEP CONTENT === */}
                <div className="relative">
                    {step === 'upload' && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <DocumentDropzone onUploadComplete={handleUploadComplete} />

                            {/* AI Info Panel */}
                            <div className="mt-6 p-4 bg-[#0C0C0C] border border-[rgba(212,168,83,0.2)] border-l-4 border-l-[#D4A853]">
                                <div className="flex items-start gap-3">
                                    <span className="text-lg">⚡</span>
                                    <div>
                                        <h3 className="text-sm text-[#D4A853] font-medium uppercase tracking-wider">
                                            AI-POWERED EXTRACTION
                                        </h3>
                                        <p className="text-[11px] text-[#6B6B6B] mt-1 leading-relaxed">
                                            Upload PRDs, specs, or project documents. Our AI will extract tasks,
                                            timelines, and dependencies automatically.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {step === 'parsing' && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-[#0C0C0C] border border-[rgba(212,168,83,0.2)] p-8 flex flex-col items-center gap-6"
                        >
                            {/* AI Processing Animation */}
                            <div className="w-20 h-20 relative">
                                <div className="absolute inset-0 border-2 border-[#D4A853]/20 rounded-full" />
                                <motion.div
                                    className="absolute inset-0 border-2 border-[#D4A853] rounded-full border-t-transparent"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-2xl">🤖</span>
                                </div>
                            </div>

                            <div className="text-center space-y-2">
                                <h3 className="text-lg font-medium text-[#D4A853] uppercase tracking-wider">
                                    AI ANALYZING INTEL...
                                </h3>
                                <p className="text-xs text-[#6B6B6B] tracking-wider">
                                    Extracting tasks, dependencies, and timelines
                                </p>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-full">
                                <div className="flex justify-between text-[9px] text-[#6B6B6B] mb-1 tracking-wider">
                                    <span>PROCESSING</span>
                                    <span>{progress}%</span>
                                </div>
                                <div className="h-1 bg-[#1E1E1E] overflow-hidden">
                                    <motion.div
                                        className="h-full bg-gradient-to-r from-[#D4A853] to-[#4ADE80]"
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progress}%` }}
                                        transition={{ duration: 0.3 }}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {step === 'review' && parsedData && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="space-y-6"
                        >
                            {/* Success Banner */}
                            <div className="bg-[rgba(74,222,128,0.1)] border border-[rgba(74,222,128,0.3)] p-4 flex items-center gap-3">
                                <div className="w-3 h-3 bg-[#4ADE80] status-online" />
                                <div>
                                    <p className="font-medium text-[#4ADE80] uppercase tracking-wider text-sm">
                                        INTEL EXTRACTED SUCCESSFULLY
                                    </p>
                                    <p className="text-[10px] text-[#4ADE80]/70 tracking-wider">
                                        {parsedData.tasks?.length || 0} OPERATIONAL TASKS IDENTIFIED
                                    </p>
                                </div>
                            </div>

                            {/* Task List */}
                            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-2">
                                {parsedData.tasks?.map((task: any, i: number) => (
                                    <div
                                        key={i}
                                        className="p-4 bg-[#0C0C0C] border border-[rgba(212,168,83,0.15)] border-l-4 border-l-[#3B82F6] flex items-start gap-3"
                                    >
                                        <div className="text-[10px] font-mono text-[#6B6B6B] bg-[#1E1E1E] px-1.5 py-0.5 border border-[rgba(212,168,83,0.1)]">
                                            {String(i + 1).padStart(2, '0')}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <h4 className="font-medium text-[#E5E5E5] text-sm">{task.title}</h4>
                                                <span className="text-[9px] font-mono text-[#D4A853] bg-[#D4A853]/10 px-1.5 py-0.5 border border-[#D4A853]/30 uppercase">
                                                    {task.difficulty}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-[#6B6B6B] mt-1 line-clamp-2">
                                                {task.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-[rgba(212,168,83,0.1)]">
                                <button
                                    onClick={() => setStep('upload')}
                                    className="px-4 py-2 text-[11px] text-[#6B6B6B] border border-[rgba(212,168,83,0.2)] hover:border-[#D4A853]/50 hover:text-[#D4A853] uppercase tracking-wider transition-all"
                                >
                                    CANCEL
                                </button>
                                <button
                                    onClick={handleGenerate}
                                    className="px-6 py-2 bg-gradient-to-r from-[#D4A853] to-[#B8942A] text-[#0C0C0C] text-[11px] font-bold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(212,168,83,0.3)] transition-all"
                                >
                                    🚀 DEPLOY TO BATTLEFIELD
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    )
}
