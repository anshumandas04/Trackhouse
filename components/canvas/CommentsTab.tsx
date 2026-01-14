'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { v4 as uuidv4 } from 'uuid'
import type { Block } from '@/lib/hooks/use-blocks' // Assuming type availability
import { useUserProfile } from '@/lib/hooks/use-user-profile'

interface Comment {
    id: string
    content: string
    created_at: string
    user_id: string
    user: {
        full_name: string | null
        email: string
    } | null
}

export default function CommentsTab({ block }: { block: Block }) {
    const [comments, setComments] = useState<Comment[]>([])
    const [loading, setLoading] = useState(false)
    const [newComment, setNewComment] = useState('')
    const { profile } = useUserProfile()
    const scrollRef = useRef<HTMLDivElement>(null)

    const supabase = createClient()

    useEffect(() => {
        if (block.task_id) {
            fetchComments()
        }
    }, [block.task_id])

    // Scroll to bottom when comments load
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [comments])

    async function fetchComments() {
        setLoading(true)
        const { data } = await supabase
            .from('task_notes')
            .select(`
                id, content, created_at, user_id,
                user:profiles(full_name, email)
            `)
            .eq('task_id', block.task_id)
            .order('created_at', { ascending: true })

        if (data) {
            // Transform data to match Comment interface
            // Supabase returns array of objects, need to map the joined 'user' correctly
            const mapped = data.map((item: any) => ({
                id: item.id,
                content: item.content,
                created_at: item.created_at,
                user_id: item.user_id,
                user: item.user // 'user' is the alias we used in select
            }))
            setComments(mapped)
        }
        setLoading(false)
    }

    async function handlePost() {
        if (!newComment.trim() || !block.task_id || !profile) return

        const comment: Partial<Comment> = {
            id: uuidv4(),
            content: newComment,
            created_at: new Date().toISOString(),
            user_id: profile.id,
            user: { full_name: profile.full_name, email: profile.email }
        }

        // Optimistic update
        setComments([...comments, comment as Comment])
        setNewComment('')

        const { error } = await supabase
            .from('task_notes')
            .insert({
                task_id: block.task_id,
                user_id: profile.id,
                content: comment.content
            })

        if (error) {
            console.error('Failed to post comment', error)
            // Rollback
            setComments(prev => prev.filter(c => c.id !== comment.id))
        }
    }

    if (!block.task_id) {
        return (
            <div className="p-4 text-center text-slate-500 text-xs italic">
                This block is not linked to a task. Convert it to a task to adds comments.
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full min-h-[300px]">
            {/* Comments List */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[400px]">
                {loading && <p className="text-xs text-slate-500">Loading discussion...</p>}
                {!loading && comments.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-4">No comments yet. Start the discussion.</p>
                )}
                {comments.map(c => (
                    <div key={c.id} className="flex gap-2 group">
                        <div className="w-6 h-6 rounded-full bg-slate-700 flex-shrink-0 flex items-center justify-center text-[10px] text-slate-300 border border-slate-600">
                            {c.user?.full_name?.charAt(0) || c.user?.email?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1 space-y-1">
                            <div className="flex items-baseline justify-between">
                                <span className="text-xs font-semibold text-slate-300">{c.user?.full_name || 'User'}</span>
                                <span className="text-[10px] text-slate-600">{new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className="text-xs text-slate-400 bg-slate-800/50 p-2 rounded-lg rounded-tl-none border border-slate-800">
                                {c.content}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-slate-800/50 bg-[#0A0A0B]/50">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handlePost()}
                        placeholder="Write a comment..."
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 placeholder-slate-600"
                    />
                    <button
                        onClick={handlePost}
                        disabled={!newComment.trim()}
                        className="p-2 bg-blue-600/20 text-blue-400 rounded-lg disabled:opacity-50 hover:bg-blue-600/30 transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    )
}
