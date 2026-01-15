'use client'

import { motion } from 'framer-motion'

interface ParsingProgressProps {
    progress: number
    status?: string
}

export default function ParsingProgress({ progress, status = 'Analyzing...' }: ParsingProgressProps) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-slate-900/50 border border-slate-800 rounded-xl p-8 flex flex-col items-center gap-6"
        >
            {/* Animated AI Icon */}
            <div className="w-16 h-16 relative">
                <div className="absolute inset-0 border-4 border-slate-800 rounded-full" />
                <motion.div
                    className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-blue-400">
                    AI
                </div>
            </div>

            {/* Status Text */}
            <div className="text-center space-y-2">
                <h3 className="text-lg font-medium text-slate-200">Analyzing Document Structure...</h3>
                <p className="text-sm text-slate-500">{status}</p>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                />
            </div>

            {/* Progress Percentage */}
            <p className="text-xs font-mono text-slate-500">{Math.round(progress)}%</p>
        </motion.div>
    )
}
