interface EmptyStateProps {
    title: string
    description?: string
    action?: {
        label: string
        href: string
    }
}

export default function EmptyState({ title, description, action }: EmptyStateProps) {
    return (
        <div className="text-center py-12">
            <div className="text-gray-500 mb-4">
                <svg
                    className="mx-auto h-12 w-12"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                    />
                </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-300">{title}</h3>
            {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
            {action && (
                <div className="mt-4">
                    <a
                        href={action.href}
                        className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium"
                    >
                        {action.label}
                    </a>
                </div>
            )}
        </div>
    )
}
