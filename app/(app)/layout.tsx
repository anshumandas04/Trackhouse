import { getCurrentUserProfile } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'

export default async function AppLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const profile = await getCurrentUserProfile()

    if (!profile) {
        return redirect('/login')
    }

    return (
        <div className="min-h-screen bg-[#050505] text-slate-200 selection:bg-[#D4A853]/30">
            <Sidebar />
            <Topbar user={{
                email: profile.email,
                full_name: profile.full_name,
                role: profile.role,
            }} />

            <main className="pl-64 pt-16">
                <div className="min-h-[calc(100vh-4rem)]">
                    {children}
                </div>
            </main>
        </div>
    )
}
