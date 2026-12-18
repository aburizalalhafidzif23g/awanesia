import { useForm } from '@inertiajs/react'
import { GraduationCap, CheckCircle2, Clock, XCircle, MailCheck } from 'lucide-react'
import ClientLayout from '@/Layouts/ClientLayout'
import { Btn, Card, Field, StatusBadge } from '@/Components/ui'

function StudentCard({ profile, suffixes }) {
    const { data, setData, post, processing, errors } = useForm({ nim: profile.nim || '', campus: profile.campus || '', campus_email: profile.campus_email || '' })
    const st = profile.student_status
    return (
        <Card title="Verifikasi Mahasiswa" subtitle="Dapatkan harga khusus mahasiswa untuk semua paket." action={<StatusBadge status={st} />}>
            {st === 'approved' ? (
                <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" /> Terverifikasi: {profile.campus} · NIM {profile.nim}. Harga mahasiswa otomatis dipakai saat order.
                </div>
            ) : (
                <form onSubmit={(e) => { e.preventDefault(); post('/client/student', { preserveScroll: true }) }} className="space-y-4">
                    {st === 'pending' && (
                        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
                            <Clock className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                                Pengajuan sedang ditinjau admin.
                                <span className="mt-1 flex items-center gap-1.5 font-semibold">
                                    <MailCheck className="h-4 w-4" /> Email kampus: {profile.campus_email_verified ? 'sudah dikonfirmasi' : 'cek inbox untuk tautan konfirmasi'}
                                </span>
                            </div>
                        </div>
                    )}
                    {st === 'rejected' && (
                        <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
                            <XCircle className="mt-0.5 h-5 w-5 shrink-0" /> Pengajuan ditolak{profile.student_note ? `: ${profile.student_note}` : '.'} Perbaiki data lalu ajukan ulang.
                        </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="NIM" error={errors.nim}><input className="input" value={data.nim} onChange={(e) => setData('nim', e.target.value)} required /></Field>
                        <Field label="Kampus" error={errors.campus}><input className="input" value={data.campus} onChange={(e) => setData('campus', e.target.value)} placeholder="Universitas Buana Perjuangan Karawang" required /></Field>
                    </div>
                    <Field label="Email kampus" error={errors.campus_email} hint={`Harus berakhiran ${suffixes.join(' / ')}. Kami kirim tautan konfirmasi ke email ini.`}>
                        <input type="email" className="input" value={data.campus_email} onChange={(e) => setData('campus_email', e.target.value)} placeholder="nim@mhs.ubpkarawang.ac.id" required />
                    </Field>
                    <Btn type="submit" disabled={processing}><GraduationCap className="h-4 w-4" /> {st === 'none' ? 'Ajukan Verifikasi' : 'Kirim Ulang Pengajuan'}</Btn>
                </form>
            )}
        </Card>
    )
}

export default function Profile({ profile, studentSuffixes }) {
    const info = useForm({ name: profile.name, phone: profile.phone || '' })
    const pass = useForm({ current_password: '', password: '', password_confirmation: '' })
    return (
        <ClientLayout title="Profil" heading="Profil Akun" subtitle={profile.email}>
            <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                    <Card title="Data diri">
                        <form onSubmit={(e) => { e.preventDefault(); info.put('/client/profile', { preserveScroll: true }) }} className="space-y-4">
                            <Field label="Nama" error={info.errors.name}><input className="input" value={info.data.name} onChange={(e) => info.setData('name', e.target.value)} /></Field>
                            <Field label="No. WhatsApp" error={info.errors.phone}><input className="input" value={info.data.phone} onChange={(e) => info.setData('phone', e.target.value)} /></Field>
                            <Btn type="submit" disabled={info.processing}>Simpan</Btn>
                        </form>
                    </Card>
                    <Card title="Ganti password">
                        <form onSubmit={(e) => { e.preventDefault(); pass.put('/client/password', { preserveScroll: true, onSuccess: () => pass.reset() }) }} className="space-y-4">
                            <Field label="Password sekarang" error={pass.errors.current_password}><input type="password" className="input" value={pass.data.current_password} onChange={(e) => pass.setData('current_password', e.target.value)} /></Field>
                            <Field label="Password baru" error={pass.errors.password}><input type="password" className="input" value={pass.data.password} onChange={(e) => pass.setData('password', e.target.value)} /></Field>
                            <Field label="Ulangi password baru"><input type="password" className="input" value={pass.data.password_confirmation} onChange={(e) => pass.setData('password_confirmation', e.target.value)} /></Field>
                            <Btn type="submit" disabled={pass.processing}>Ganti Password</Btn>
                        </form>
                    </Card>
                </div>
                <StudentCard profile={profile} suffixes={studentSuffixes} />
            </div>
        </ClientLayout>
    )
}
