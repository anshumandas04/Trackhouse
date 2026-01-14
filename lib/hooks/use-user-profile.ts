'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'

export type UserRole = 'admin' | 'member'

export interface UserProfile {
    id: string
    email: string
    full_name: string | null
    role: UserRole
}

/**
 * React hook to get the current user's profile.
 * For client components only.
 */
export function useUserProfile() {
    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)

    useEffect(() => {
        async function fetchProfile() {
            try {
                const supabase = createClient()

                const { data: { user } } = await supabase.auth.getUser()

                if (!user) {
                    setProfile(null)
                    setLoading(false)
                    return
                }

                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .select('id, email, full_name, role')
                    .eq('id', user.id)
                    .single()

                if (profileError) {
                    throw profileError
                }

                setProfile(profileData as UserProfile)
            } catch (err) {
                setError(err as Error)
            } finally {
                setLoading(false)
            }
        }

        fetchProfile()
    }, [])

    return { profile, loading, error, isAdmin: profile?.role === 'admin' }
}
