'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { Block } from '@/lib/hooks/use-blocks'
import type { Wire } from '@/lib/hooks/use-wires'
import { useUserProfile } from '@/lib/hooks/use-user-profile'
import { useCanvasStore } from '@/lib/store/canvas-store'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import CommentsTab from './CommentsTab'

interface InspectorProps {
    onClose: () => void
}

const WIRE_TYPE_OPTIONS = [
    { value: 'depends_on', label: 'Dependencies (Blue)' },
    { value: 'blocked_by', label: 'Blocked By (Red)' },
    { value: 'related', label: 'Related (Purple)' },
    { value: 'sequence', label: 'Sequence (Green)' },
]

const LINE_STYLE_OPTIONS = [
    { value: 'solid', label: 'Solid' },
    { value: 'dashed', label: 'Dashed' },
]

const STATUS_OPTIONS = [
    { value: 'todo', label: 'To Do' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'review', label: 'Review' },
    { value: 'done', label: 'Done' },
]

const PRIORITY_OPTIONS = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
]

const BLOCK_TYPE_OPTIONS = [
    { value: 'task', label: '🟦 Task' },
    { value: 'bug', label: '🟥 Bug' },
    { value: 'feature', label: '🟪 Feature' },
    { value: 'meeting', label: '📅 Meeting' },
    { value: 'note', label: '📝 Note' },
    { value: 'idea', label: '💡 Idea' },
]

export default function Inspector({ onClose }: InspectorProps) {
    const [isDeleting, setIsDeleting] = useState(false)
    const { profile: user, isAdmin, loading } = useUserProfile()
    const [members, setMembers] = useState<{ id: string; full_name: string; email: string }[]>([])

    const supabase = createClient()
    const [activeTab, setActiveTab] = useState<'details' | 'discussion'>('details')


    // Store Selectors
    const selectedBlockId = useCanvasStore(state => state.interaction.selectedBlockId)
    const selectedWireId = useCanvasStore(state => state.interaction.selectedWireId)
    const blocks = useCanvasStore(state => state.blocks)
    const wires = useCanvasStore(state => state.wires)

    // Actions
    const updateBlock = useCanvasStore(state => state.updateBlock)
    const deleteBlock = useCanvasStore(state => state.deleteBlock)
    const updateWire = useCanvasStore(state => state.updateWire)
    const deleteWire = useCanvasStore(state => state.deleteWire)

    // Derived State
    const block = selectedBlockId ? blocks.find(b => b.id === selectedBlockId) || null : null
    const wire = selectedWireId ? wires.find(w => w.id === selectedWireId) || null : null

    useEffect(() => {
        if (isAdmin && block) {
            const fetchMembers = async () => {
                const { data } = await supabase.from('profiles').select('id, full_name, email')
                if (data) setMembers(data)
            }
            fetchMembers()
        }
    }, [isAdmin, block?.id])

    if (loading) return null

    // Permission checks
    const canEditBlock = !!block && (isAdmin || block.owner_id === user?.id)
    const canEditWire = !!wire && (isAdmin || true)

    if (!block && !wire) {
        return (
            <div className="w-80 bg-[#0F1012]/80 backdrop-blur-xl border-l border-slate-800/50 p-6 h-full font-mono">
                <div className="text-center text-slate-500 py-12">
                    <svg className="w-12 h-12 mx-auto mb-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                    </svg>
                    <p className="font-medium text-slate-400">Select Item</p>
                    <p className="text-xs mt-2 text-slate-600">Click a block or wire to edit</p>
                </div>
            </div>
        )
    }

    // Render Wire Inspector
    if (!block && wire) {
        return (
            <div className="w-80 bg-[#0F1012]/80 backdrop-blur-xl border-l border-slate-800/50 flex flex-col h-full font-sans">
                <div className="p-4 border-b border-slate-800/50 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-200">Wire Details</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-200 transition-colors">
                        ✕
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    <Select
                        id="wire_type"
                        label="Connection Type"
                        value={wire.wire_type}
                        onChange={(e) => updateWire(wire.id, { wire_type: e.target.value as Wire['wire_type'] })}
                        options={WIRE_TYPE_OPTIONS}
                        disabled={!canEditWire}
                    />
                    <Select
                        id="line_style"
                        label="Line Style"
                        value={wire.line_style}
                        onChange={(e) => updateWire(wire.id, { line_style: e.target.value as Wire['line_style'] })}
                        options={LINE_STYLE_OPTIONS}
                        disabled={!canEditWire}
                    />
                    <Input
                        id="label"
                        label="Label (Optional)"
                        value={wire.label || ''}
                        onChange={(e) => updateWire(wire.id, { label: e.target.value })}
                        placeholder="e.g. blocks"
                        disabled={!canEditWire}
                    />
                    <div className="pt-4 border-t border-slate-800/50">
                        <p className="text-xs text-slate-500 mb-2">Metadata</p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 font-mono">
                            <div>ID: {wire.id.slice(0, 8)}...</div>
                        </div>
                    </div>
                </div>
                {canEditWire && (
                    <div className="p-4 border-t border-slate-800/50">
                        <Button
                            variant="danger"
                            className="w-full"
                            onClick={async () => {
                                setIsDeleting(true)
                                await deleteWire(wire.id)
                                setIsDeleting(false)
                                onClose()
                            }}
                            loading={isDeleting}
                        >
                            Delete Connection
                        </Button>
                    </div>
                )}
            </div>
        )
    }

    if (!block) return null

    const blockId = block.id

    async function handleDelete() {
        setIsDeleting(true)
        await deleteBlock(blockId)
        setIsDeleting(false)
        onClose()
    }

    return (
        <div className="w-80 bg-[#0F1012]/80 backdrop-blur-xl border-l border-slate-800/50 flex flex-col h-full font-sans">
            {/* Header */}
            <div className="p-4 border-b border-slate-800/50">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col">
                        <h2 className="font-semibold text-slate-200">Inspector</h2>
                        {!canEditBlock && <span className="text-xs text-amber-500/80 font-mono">Read Only</span>}
                    </div>
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-200 transition-colors">
                        ✕
                    </button>
                </div>
                {/* Tabs */}
                <div className="flex bg-black/40 p-1 rounded-lg border border-white/5">
                    <button
                        onClick={() => setActiveTab('details')}
                        className={`flex-1 py-1.5 text-[10px] uppercase tracking-wider font-medium rounded transition-all ${activeTab === 'details' ? 'bg-slate-700/50 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Details
                    </button>
                    <button
                        onClick={() => setActiveTab('discussion')}
                        className={`flex-1 py-1.5 text-[10px] uppercase tracking-wider font-medium rounded transition-all ${activeTab === 'discussion' ? 'bg-slate-700/50 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Discussion
                    </button>
                </div>
            </div>

            {/* Content */}
            {activeTab === 'discussion' ? (
                <div className="flex-1 overflow-hidden">
                    <CommentsTab block={block} />
                </div>
            ) : (
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {/* Admin Only: Assignee */}
                    {isAdmin && (
                        <div className="pb-4 border-b border-slate-800/50">
                            <Select
                                id="assignee"
                                label="Assignee (Admin Only)"
                                value={block.owner_id || ''}
                                onChange={(e) => updateBlock(block.id, { owner_id: e.target.value || null })}
                                options={[
                                    { value: '', label: 'Unassigned' },
                                    ...members.map(m => ({ value: m.id, label: m.full_name || m.email }))
                                ]}
                            />
                        </div>
                    )}

                    {/* Block Type */}
                    <Select
                        id="block_type"
                        label="Type"
                        value={block.block_type}
                        onChange={(e) => updateBlock(block.id, { block_type: e.target.value as Block['block_type'] })}
                        options={BLOCK_TYPE_OPTIONS}
                        disabled={!canEditBlock}
                    />

                    {/* Title */}
                    <Input
                        id="title"
                        label="Title"
                        value={block.title}
                        onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                        placeholder="Block title"
                        disabled={!canEditBlock}
                    />

                    {/* Description */}
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">Description</label>
                        <textarea
                            value={block.description || ''}
                            onChange={(e) => updateBlock(block.id, { description: e.target.value })}
                            placeholder={canEditBlock ? "Add description..." : "No description"}
                            rows={3}
                            disabled={!canEditBlock}
                            className="w-full px-3 py-2 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        />
                    </div>

                    {/* Status */}
                    <Select
                        id="status"
                        label="Status"
                        value={block.status}
                        onChange={(e) => updateBlock(block.id, { status: e.target.value })}
                        options={STATUS_OPTIONS}
                        disabled={!canEditBlock}
                    />

                    {/* Priority */}
                    <Select
                        id="priority"
                        label="Priority"
                        value={block.priority}
                        onChange={(e) => updateBlock(block.id, { priority: e.target.value })}
                        options={PRIORITY_OPTIONS}
                        disabled={!canEditBlock}
                    />

                    {/* Time Range */}
                    <div className="space-y-3 pt-2 border-t border-slate-800/50">
                        <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">Timeline</label>
                        <div className="grid grid-cols-2 gap-2">
                            <Input
                                id="start_time"
                                type="datetime-local"
                                // label="Start"
                                value={block.start_time?.slice(0, 16) || ''}
                                onChange={(e) => updateBlock(block.id, { start_time: e.target.value ? new Date(e.target.value).toISOString() : null })}
                                disabled={!canEditBlock}
                            />
                            <Input
                                id="end_time"
                                type="datetime-local"
                                // label="End"
                                value={block.end_time?.slice(0, 16) || ''}
                                onChange={(e) => updateBlock(block.id, { end_time: e.target.value ? new Date(e.target.value).toISOString() : null })}
                                disabled={!canEditBlock}
                            />
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-400 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={block.is_time_locked}
                                onChange={(e) => updateBlock(block.id, { is_time_locked: e.target.checked })}
                                className="rounded bg-slate-800 border-slate-600 text-blue-500 focus:ring-0"
                                disabled={!canEditBlock}
                            />
                            Lock time (disable drag adjustment)
                        </label>
                    </div>

                    {/* Position Info */}
                    <div className="pt-4 border-t border-slate-800/50">
                        <p className="text-xs text-slate-500 mb-2 font-mono">GEOMETRY</p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 font-mono">
                            <div>X: {Math.round(block.x)}</div>
                            <div>Y: {Math.round(block.y)}</div>
                            <div>W: {Math.round(block.width)}</div>
                            <div>H: {Math.round(block.height)}</div>
                        </div>
                    </div>

                    {/* Checklist (from metadata) */}
                    <div className="pt-4 border-t border-slate-800/50">
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Checklist</p>
                        <ChecklistEditor
                            items={(block.metadata?.checklist as { id: string; text: string; checked: boolean }[]) || []}
                            onChange={(checklist) => updateBlock(block.id, { metadata: { ...block.metadata, checklist } })}
                            readOnly={!canEditBlock}
                        />
                    </div>
                </div>
            )}

            {/* Footer */}
            {canEditBlock && (
                <div className="p-4 border-t border-slate-800/50">
                    <Button
                        variant="danger"
                        className="w-full opacity-80 hover:opacity-100"
                        onClick={handleDelete}
                        loading={isDeleting}
                    >
                        Delete Block
                    </Button>
                </div>
            )}
        </div>
    )
}

// Simple checklist editor
function ChecklistEditor({
    items,
    onChange,
    readOnly,
}: {
    items: { id: string; text: string; checked: boolean }[]
    onChange: (items: { id: string; text: string; checked: boolean }[]) => void
    readOnly?: boolean
}) {
    const [newItem, setNewItem] = useState('')

    function addItem() {
        if (!newItem.trim() || readOnly) return
        onChange([
            ...items,
            { id: `item-${Date.now()}`, text: newItem.trim(), checked: false },
        ])
        setNewItem('')
    }

    function toggleItem(id: string) {
        if (readOnly) return
        onChange(items.map((item) => item.id === id ? { ...item, checked: !item.checked } : item))
    }

    function removeItem(id: string) {
        if (readOnly) return
        onChange(items.filter((item) => item.id !== id))
    }

    return (
        <div className="space-y-2">
            {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 group">
                    <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => toggleItem(item.id)}
                        disabled={readOnly}
                        className="rounded bg-slate-800 border-slate-600 disabled:cursor-not-allowed text-blue-500 focus:ring-0"
                    />
                    <span className={`flex-1 text-sm ${item.checked ? 'text-slate-600 line-through' : 'text-slate-300'}`}>
                        {item.text}
                    </span>
                    {!readOnly && (
                        <button
                            onClick={() => removeItem(item.id)}
                            className="opacity-0 group-hover:opacity-100 text-rose-500/50 hover:text-rose-500 text-xs transition-opacity"
                        >
                            ✕
                        </button>
                    )}
                </div>
            ))}
            {!readOnly && (
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newItem}
                        onChange={(e) => setNewItem(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addItem()}
                        placeholder="Add item..."
                        className="flex-1 px-2 py-1.5 text-sm bg-slate-900/50 border border-slate-700/50 rounded text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500/50 transition-colors"
                    />
                    <button
                        onClick={addItem}
                        className="px-2 py-1 text-sm bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded transition-colors"
                    >
                        +
                    </button>
                </div>
            )}
        </div>
    )
}
