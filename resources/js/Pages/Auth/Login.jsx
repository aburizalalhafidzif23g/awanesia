import { Link, useForm } from '@inertiajs/react'
import { Mail, Lock, Loader2, LogIn, LayoutDashboard } from 'lucide-react'
import AuthLayout from '@/Layouts/AuthLayout'
import { Field } from '@/Components/ui'

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({ email: '', password: '', remember: true })
    const submit = (e) => {
        e.preventDefault()
        post('/login')
    }
    return (
        <AuthLayout title="Login Panel">
            <form onSubmit={submit}>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><LayoutDashboard className="h-6 w-6" /></span>
                <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Login Panel</h1>
                <p className="mt-1 text-slate-500">Kelola layanan, tagihan, dan control panel server kamu.</p>

                <div className="mt-6 space-y-4">
                    <Field label="Email" error={errors.email}>
                        <span className="relative block">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input type="email" required autoComplete="email" value={data.email} onChange={(e) => setData('email', e.target.value)} className="input h-12 pl-10" placeholder="nama@email.com" />
                        </span>
                    </Field>
                    <Field label="Password" error={errors.password}>
                        <span className="relative block">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input type="password" required autoComplete="current-password" value={data.password} onChange={(e) => setData('password', e.target.value)} className="input h-12 pl-10" />
                        </span>
                    </Field>
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                        <input type="checkbox" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" /> Ingat saya
                    </label>
                </div>

                <button disabled={processing} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 disabled:opacity-70">
                    {processing ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogIn className="h-5 w-5" />} {processing ? 'Memeriksa…' : 'Masuk'}
                </button>
                <p className="mt-5 text-center text-sm text-slate-600">
                    Belum punya akun? <Link href="/register" className="font-semibold text-indigo-600 hover:underline">Daftar gratis</Link>
                </p>
            </form>
        </AuthLayout>
    )
}
