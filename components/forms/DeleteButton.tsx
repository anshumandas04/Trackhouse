'use client'

import { useFormStatus } from 'react-dom'
import Button from '@/components/ui/Button'
import ConfirmDialog from './ConfirmDialog'

interface DeleteButtonProps {
    action: () => Promise<void>
    itemName?: string
}

function SubmitButton() {
    const { pending } = useFormStatus()
    return (
        <Button type="submit" variant="danger" size="sm" loading={pending}>
            Delete
        </Button>
    )
}

export default function DeleteButton({ action, itemName = 'item' }: DeleteButtonProps) {
    return (
        <ConfirmDialog
            title={`Delete ${itemName}?`}
            message={`Are you sure you want to delete this ${itemName}? This action cannot be undone.`}
            confirmLabel="Delete"
            variant="danger"
            onConfirm={action}
            trigger={
                <Button variant="danger" size="sm">
                    Delete
                </Button>
            }
        />
    )
}
