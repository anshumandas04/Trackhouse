'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { login, signup } from '@/app/(auth)/actions'

interface LoginFormProps {
    error?: string
}

export default function LoginForm({ error: initialError }: LoginFormProps) {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(initialError)
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const router = useRouter()

    async function handleSubmit(formData: FormData) {
        setLoading(true)
        setError(undefined)

        try {
            if (mode === 'login') {
                await login(formData)
            } else {
                await signup(formData)
            }
        } catch (e) {
            setError('Authentication failed. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="w-full max-w-sm mx-auto">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                    Trackhouse
                </h1>
                <p className="text-slate-400 mt-2">
                    {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
                </p>
            </div>

            <form action={handleSubmit} className="space-y-4">
                <Input
                    id="email"
                    name="email"
                    type="email"
                    label="Email"
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                />

                <Input
                    id="password"
                    name="password"
                    type="password"
                    label="Password"
                    placeholder="••••••••"
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />

                {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                        {error}
                    </div>
                )}

                <Button type="submit" className="w-full" loading={loading}>
                    {mode === 'login' ? 'Sign In' : 'Sign Up'}
                </Button>

                <div className="text-center">
                    <button
                        type="button"
                        onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                        className="text-sm text-slate-400 hover:text-white transition-colors"
                    >
                        {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
                    </button>
                </div>
            </form>
        </div>
    )
}
