import { Head, Link } from '@inertiajs/react'
import { ArrowLeft } from 'lucide-react'
import { Flash, Logo } from '@/Components/ui'

export default function AuthLayout({ title, children }) {
    return (
        <div className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-50 px-4 py-16">
            <Head title={title} />
            <Flash />
            <div className="bg-grid pointer-events-none absolute inset-0" />
            <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[48rem] max-w-full -translate-x-1/2 animate-glow rounded-full bg-indigo-300/30 blur-3xl" />
            <div className="relative w-full max-w-md animate-fade-up">
                <Link href="/" className="mb-8 flex justify-center"><Logo size="lg" /></Link>
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-indigo-900/5 sm:p-8">{children}</div>
                <Link href="/" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600">
                    <ArrowLeft className="h-4 w-4" /> Kembali ke beranda
                </Link>
            </div>
        </div>
    )
}
