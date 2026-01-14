import { ReactNode } from 'react'

interface CardProps {
    children: ReactNode
    className?: string
    hover?: boolean
    padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddingStyles = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
}

export default function Card({ children, className = '', hover = false, padding = 'md' }: CardProps) {
    return (
        <div
            className={`
        bg-slate-800/50 backdrop-blur-sm
        border border-slate-700/50
        rounded-xl
        ${hover ? 'hover:bg-slate-800/80 hover:border-slate-600/50 transition-all duration-200 cursor-pointer' : ''}
        ${paddingStyles[padding]}
        ${className}
      `}
        >
            {children}
        </div>
    )
}
