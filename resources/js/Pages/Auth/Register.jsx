import { Link, useForm } from '@inertiajs/react'
import { Loader2, UserPlus } from 'lucide-react'
import AuthLayout from '@/Layouts/AuthLayout'
import { Field } from '@/Components/ui'

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({ name: '', email: '', phone: '', password: '', password_confirmation: '' })
    const submit = (e) => {
        e.preventDefault()
        post('/register')
    }
    const input = (k, props = {}) => <input {...props} value={data[k]} onChange={(e) => setData(k, e.target.value)} className="input h-12" />

    return (
        <AuthLayout title="Daftar Akun">
            <form onSubmit={submit}>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><UserPlus className="h-6 w-6" /></span>
                <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Buat akun</h1>
                <p className="mt-1 text-slate-500">Mahasiswa? Setelah daftar, ajukan verifikasi di menu Profil untuk harga khusus.</p>
                <div className="mt-6 space-y-4">
                    <Field label="Nama lengkap" error={errors.name}>{input('name', { required: true, autoComplete: 'name' })}</Field>
                    <Field label="Email" error={errors.email}>{input('email', { type: 'email', required: true, autoComplete: 'email' })}</Field>
                    <Field label="No. WhatsApp" error={errors.phone}>{input('phone', { required: true, inputMode: 'tel', placeholder: '081234567890' })}</Field>
                    <Field label="Password" error={errors.password} hint="Minimal 8 karakter">{input('password', { type: 'password', required: true, autoComplete: 'new-password' })}</Field>
                    <Field label="Ulangi password">{input('password_confirmation', { type: 'password', required: true, autoComplete: 'new-password' })}</Field>
                </div>
                <button disabled={processing} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 disabled:opacity-70">
                    {processing && <Loader2 className="h-5 w-5 animate-spin" />} Daftar
                </button>
                <p className="mt-5 text-center text-sm text-slate-600">
                    Sudah punya akun? <Link href="/login" className="font-semibold text-indigo-600 hover:underline">Login</Link>
                </p>
            </form>
        </AuthLayout>
    )
}
