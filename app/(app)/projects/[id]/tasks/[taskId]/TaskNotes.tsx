'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'

interface Note {
    id: string
    content: string
    created_at: string
    user_id: string
    user?: {
        email: string
        full_name: string | null
    }
}

interface TaskNotesProps {
    taskId: string
    currentUserId: string
}

export default function TaskNotes({ taskId, currentUserId }: TaskNotesProps) {
    const [notes, setNotes] = useState<Note[]>([])
    const [newNote, setNewNote] = useState('')
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)

    const supabase = createClient()

    async function fetchNotes() {
        const { data, error } = await supabase
            .from('task_notes')
            .select(`
        id, content, created_at, user_id,
        user:profiles(email, full_name)
      `)
            .eq('task_id', taskId)
            .order('created_at', { ascending: true })

        if (error) {
            console.error('Error fetching notes:', error)
        } else {
            setNotes(data as unknown as Note[])
        }
        setLoading(false)
    }

    useEffect(() => {
        fetchNotes()

        // Subscribe to realtime updates
        const channel = supabase
            .channel(`task-notes-${taskId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'task_notes',
                    filter: `task_id=eq.${taskId}`,
                },
                () => {
                    fetchNotes()
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [taskId])

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!newNote.trim() || submitting) return

        setSubmitting(true)
        const { error } = await supabase
            .from('task_notes')
            .insert({
                task_id: taskId,
                user_id: currentUserId,
                content: newNote.trim(),
            })

        if (error) {
            console.error('Error adding note:', error)
            alert('Failed to add note')
        } else {
            setNewNote('')
            fetchNotes()
        }
        setSubmitting(false)
    }

    async function handleDelete(noteId: string) {
        if (!confirm('Delete this note?')) return

        const { error } = await supabase
            .from('task_notes')
            .delete()
            .eq('id', noteId)

        if (error) {
            console.error('Error deleting note:', error)
            alert('Failed to delete note')
        } else {
            fetchNotes()
        }
    }

    if (loading) {
        return <div className="text-gray-400">Loading notes...</div>
    }

    return (
        <section>
            <h2 className="text-lg font-semibold mb-4">Notes ({notes.length})</h2>

            <form onSubmit={handleSubmit} className="mb-4">
                <textarea
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Add a note..."
                    rows={3}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="submit"
                    disabled={submitting || !newNote.trim()}
                    className="mt-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 px-4 py-2 rounded text-sm"
                >
                    {submitting ? 'Adding...' : 'Add Note'}
                </button>
            </form>

            <div className="space-y-3">
                {notes.length === 0 ? (
                    <p className="text-gray-500">No notes yet.</p>
                ) : (
                    notes.map((note) => (
                        <div key={note.id} className="bg-slate-800 p-4 rounded-lg">
                            <div className="flex justify-between items-start">
                                <div className="text-sm text-gray-400">
                                    {note.user?.full_name || note.user?.email || 'Unknown'} •{' '}
                                    {new Date(note.created_at).toLocaleString()}
                                </div>
                                {note.user_id === currentUserId && (
                                    <button
                                        onClick={() => handleDelete(note.id)}
                                        className="text-red-400 hover:text-red-300 text-sm"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                            <p className="mt-2 whitespace-pre-wrap">{note.content}</p>
                        </div>
                    ))
                )}
            </div>
        </section>
    )
}
