'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function SettingsPage() {
    const [profile, setProfile] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'profile' | 'system' | 'workspace'>('profile')
    const router = useRouter()

    useEffect(() => {
        async function fetchProfile() {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()

            if (!user) {
                router.push('/login')
                return
            }

            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single()

            setProfile(data)
            setLoading(false)
        }
        fetchProfile()
    }, [router])

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0C0C0C] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[#D4A853] border-t-transparent animate-spin" />
            </div>
        )
    }

    const tabs = [
        { id: 'profile', label: 'OPERATOR PROFILE', icon: '👤' },
        { id: 'system', label: 'SYSTEM CONFIG', icon: '⚙️' },
        { id: 'workspace', label: 'WORKSPACE PROTOCOLS', icon: '🏢' },
    ]

    return (
        <div className="min-h-screen bg-[#0C0C0C] text-[#E5E5E5] font-mono p-8 tactical-grid">
            {/* Header */}
            <div className="mb-8 flex items-end justify-between border-b border-[rgba(212,168,83,0.2)] pb-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 bg-[#D4A853] animate-pulse" />
                        <span className="text-[10px] text-[#D4A853] tracking-[0.2em] uppercase">
                            SYSTEM ADMINISTRATION
                        </span>
                    </div>
                    <h1 className="text-3xl font-bold uppercase tracking-tight">
                        GLOBAL SETTINGS
                    </h1>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar Navigation */}
                <div className="space-y-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-all border-l-2 ${activeTab === tab.id
                                    ? 'bg-[rgba(212,168,83,0.1)] border-[#D4A853] text-[#D4A853]'
                                    : 'border-transparent text-[#6B6B6B] hover:text-[#E5E5E5] hover:bg-[#1E1E1E]'
                                }`}
                        >
                            <span className="text-sm">{tab.icon}</span>
                            <span className="text-xs font-bold tracking-wider">{tab.label}</span>
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="lg:col-span-3 space-y-6">
                    {activeTab === 'profile' && (
                        <div className="tactical-panel p-8 space-y-6">
                            <h2 className="text-[#D4A853] text-xs tracking-widest uppercase mb-6 flex items-center gap-2">
                                <span className="text-lg">🆔</span> OPERATOR IDENTIFICATION
                            </h2>

                            <div className="flex items-start gap-8">
                                <div className="w-24 h-24 bg-[#1E1E1E] border border-[rgba(212,168,83,0.3)] flex items-center justify-center relative">
                                    <span className="text-4xl text-[#6B6B6B]">OP</span>
                                    <div className="absolute -bottom-2 -right-2 bg-[#0C0C0C] border border-[#4ADE80] px-2 py-0.5">
                                        <span className="text-[8px] text-[#4ADE80] uppercase">ACTIVE</span>
                                    </div>
                                </div>

                                <div className="flex-1 grid grid-cols-2 gap-6">
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-[#6B6B6B] uppercase tracking-wider">Full Name</label>
                                        <div className="text-sm border-b border-[rgba(212,168,83,0.2)] pb-1">
                                            {profile?.full_name || 'UNKNOWN OPERATOR'}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-[#6B6B6B] uppercase tracking-wider">Clearance Level</label>
                                        <div className="text-sm border-b border-[rgba(212,168,83,0.2)] pb-1 text-[#D4A853]">
                                            {profile?.role?.toUpperCase() || 'STANDARD'}
                                        </div>
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-[10px] text-[#6B6B6B] uppercase tracking-wider">Comm Link (Email)</label>
                                        <div className="text-sm border-b border-[rgba(212,168,83,0.2)] pb-1 font-mono">
                                            {profile?.email}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'system' && (
                        <div className="tactical-panel p-8 space-y-8">
                            <h2 className="text-[#D4A853] text-xs tracking-widest uppercase mb-6 flex items-center gap-2">
                                <span className="text-lg">⚠️</span> SYSTEM PARAMETERS
                            </h2>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="flex items-center justify-between p-4 bg-[#0A0A0A] border border-[rgba(212,168,83,0.1)]">
                                    <div>
                                        <h3 className="text-sm font-bold text-[#E5E5E5]">AI INTEL ANALYSIS</h3>
                                        <p className="text-[10px] text-[#6B6B6B]">Enable automated document breakdown</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-[#4ADE80] uppercase tracking-wider">ENABLED</span>
                                        <div className="w-8 h-4 bg-[#4ADE80]/20 rounded-full relative">
                                            <div className="absolute right-0 top-0 w-4 h-4 bg-[#4ADE80] rounded-full shadow-[0_0_10px_rgba(74,222,128,0.5)]" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-[#0A0A0A] border border-[rgba(212,168,83,0.1)]">
                                    <div>
                                        <h3 className="text-sm font-bold text-[#E5E5E5]">TACTICAL HUD OVERLAY</h3>
                                        <p className="text-[10px] text-[#6B6B6B]">Show grid, coordinates, and status indicators</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-[#4ADE80] uppercase tracking-wider">ENABLED</span>
                                        <div className="w-8 h-4 bg-[#4ADE80]/20 rounded-full relative">
                                            <div className="absolute right-0 top-0 w-4 h-4 bg-[#4ADE80] rounded-full shadow-[0_0_10px_rgba(74,222,128,0.5)]" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-[#0A0A0A] border border-[rgba(212,168,83,0.1)] opacity-50">
                                    <div>
                                        <h3 className="text-sm font-bold text-[#E5E5E5]">VOICE COMMAND (BETA)</h3>
                                        <p className="text-[10px] text-[#6B6B6B]">Voice-activated canvas control</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-[#6B6B6B] uppercase tracking-wider">OFFLINE</span>
                                        <div className="w-8 h-4 bg-[#1E1E1E] rounded-full relative">
                                            <div className="absolute left-0 top-0 w-4 h-4 bg-[#6B6B6B] rounded-full" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'workspace' && (
                        <div className="tactical-panel p-8 space-y-6">
                            <h2 className="text-[#D4A853] text-xs tracking-widest uppercase mb-6 flex items-center gap-2">
                                <span className="text-lg">🏢</span> BASE OPERATIONS
                            </h2>

                            <div className="p-4 bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.2)]">
                                <h3 className="text-sm font-bold text-[#EF4444] uppercase mb-2">Danger Zone</h3>
                                <p className="text-[10px] text-[#6B6B6B] mb-4">
                                    Irreversible actions. Proceed with caution.
                                </p>
                                <button className="px-4 py-2 border border-[#EF4444] text-[#EF4444] text-xs uppercase tracking-wider hover:bg-[#EF4444] hover:text-white transition-all">
                                    Scrub All Data
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
