import { createClient } from '@/utils/supabase/server'

export type UserRole = 'admin' | 'member'

export interface UserProfile {
    id: string
    email: string
    full_name: string | null
    role: UserRole
}

/**
 * Fetches the current user's profile from the database.
 * Returns null if user is not authenticated or profile not found.
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return null
    }

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', user.id)
        .single()

    if (error || !profile) {
        console.error('Error fetching profile:', error)
        return null
    }

    return profile as UserProfile
}

/**
 * Checks if the current user is an admin.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
    const profile = await getCurrentUserProfile()
    return profile?.role === 'admin'
}
