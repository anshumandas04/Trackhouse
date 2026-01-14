import LoginForm from '@/components/forms/LoginForm'

interface LoginPageProps {
    searchParams: Promise<{ message?: string; error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const params = await searchParams

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
            <div className="w-full p-8">
                <LoginForm error={params.error} />
            </div>
        </div>
    )
}
