type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple'

interface BadgeProps {
    children: React.ReactNode
    variant?: BadgeVariant
    size?: 'sm' | 'md'
    className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
    default: 'bg-slate-700 text-slate-300',
    success: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    danger: 'bg-red-500/20 text-red-400 border border-red-500/30',
    info: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
}

const sizeStyles = {
    sm: 'px-1.5 py-0.5 text-xs',
    md: 'px-2 py-1 text-xs',
}

export default function Badge({ children, variant = 'default', size = 'md', className = '' }: BadgeProps) {
    return (
        <span
            className={`
        inline-flex items-center rounded-md font-medium
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
        >
            {children}
        </span>
    )
}

// Preset badges for common use cases
export function StatusBadge({ status }: { status: string }) {
    const variants: Record<string, BadgeVariant> = {
        todo: 'default',
        in_progress: 'info',
        review: 'warning',
        done: 'success',
        canceled: 'danger',
        active: 'success',
        planned: 'default',
        completed: 'success',
        paused: 'warning',
        archived: 'default',
    }

    return (
        <Badge variant={variants[status] || 'default'}>
            {status.replace('_', ' ')}
        </Badge>
    )
}

export function PriorityBadge({ priority }: { priority: string }) {
    const variants: Record<string, BadgeVariant> = {
        low: 'default',
        medium: 'info',
        high: 'warning',
        urgent: 'danger',
    }

    return (
        <Badge variant={variants[priority] || 'default'} size="sm">
            {priority}
        </Badge>
    )
}

export function RoleBadge({ role }: { role: string }) {
    return (
        <Badge variant={role === 'admin' ? 'purple' : 'default'} size="sm">
            {role}
        </Badge>
    )
}
