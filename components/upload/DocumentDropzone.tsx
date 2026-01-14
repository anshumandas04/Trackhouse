'use client'

import { useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import { createClient } from '@/utils/supabase/client'

interface DocumentDropzoneProps {
    onUploadComplete: (fileUrl: string, fileName: string) => void
}

export default function DocumentDropzone({ onUploadComplete }: DocumentDropzoneProps) {
    const [isDragging, setIsDragging] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }, [])

    const handleDrop = useCallback(async (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        setError(null)

        const files = e.dataTransfer.files
        if (files.length === 0) return

        await handleUpload(files[0])
    }, [])

    const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            await handleUpload(e.target.files[0])
        }
    }, [])

    const handleUpload = async (file: File) => {
        setIsUploading(true)
        try {
            const supabase = createClient()
            const fileExt = file.name.split('.').pop()
            const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`
            const filePath = `${fileName}`

            // Upload via Supabase Storage
            const { error: uploadError } = await supabase.storage
                .from('project-documents') // As per master prompt
                .upload(filePath, file)

            if (uploadError) throw uploadError

            // Get Public URL
            const { data } = supabase.storage
                .from('project-documents')
                .getPublicUrl(filePath)

            onUploadComplete(data.publicUrl, file.name)
        } catch (err: any) {
            console.error('Upload failed', err)
            setError(err.message || 'Upload failed')
        } finally {
            setIsUploading(false)
        }
    }

    return (
        <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
                relative h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all duration-300
                ${isDragging
                    ? 'border-blue-500 bg-blue-500/10 scale-[1.02]'
                    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                }
            `}
        >
            <input
                type="file"
                accept=".pdf,.docx,.txt,.md" // Restricted types for now
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isUploading}
            />

            {isUploading ? (
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-blue-400 font-medium">Uploading...</p>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-4 pointer-events-none">
                    <div className={`
                        w-16 h-16 rounded-2xl flex items-center justify-center text-3xl
                        bg-gradient-to-br from-slate-800 to-slate-900 shadow-xl border border-white/5
                    `}>
                        📄
                    </div>
                    <div className="text-center space-y-1">
                        <p className="text-slate-200 font-medium">Drop project document here</p>
                        <p className="text-xs text-slate-500">PDF, DOCX, TXT up to 10MB</p>
                    </div>
                </div>
            )}

            {error && (
                <div className="absolute bottom-4 text-xs text-red-400 bg-red-900/20 px-2 py-1 rounded border border-red-900/30">
                    {error}
                </div>
            )}
        </div>
    )
}
