'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'

interface ConfirmDialogProps {
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    variant?: 'danger' | 'primary'
    onConfirm: () => void | Promise<void>
    trigger: React.ReactNode
}

export default function ConfirmDialog({
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    onConfirm,
    trigger,
}: ConfirmDialogProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleConfirm() {
        setLoading(true)
        try {
            await onConfirm()
            setIsOpen(false)
        } catch (error) {
            console.error('Error:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <div onClick={() => setIsOpen(true)}>
                {trigger}
            </div>

            <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title={title} size="sm">
                <div className="space-y-6">
                    <p className="text-slate-300">{message}</p>
                    <div className="flex gap-3 justify-end">
                        <Button variant="ghost" onClick={() => setIsOpen(false)} disabled={loading}>
                            {cancelLabel}
                        </Button>
                        <Button variant={variant} onClick={handleConfirm} loading={loading}>
                            {confirmLabel}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    )
}
