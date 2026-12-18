import { useState } from 'react'
import { router } from '@inertiajs/react'
import { Search, Check, X, MailCheck, MailX } from 'lucide-react'
import AdminLayout from '@/Layouts/AdminLayout'
import { Btn, Card, Pagination, StatusBadge } from '@/Components/ui'
import Modal from '@/Components/Modal'
import { fmtDate } from '@/lib/format'

export default function Users({ users, filters }) {
    const [q, setQ] = useState(filters.q || '')
    const filter = (extra) => router.get('/admin/users', { q, student: filters.student, ...extra }, { preserveState: true })
    const opts = { preserveScroll: true }
    const [rejecting, setRejecting] = useState(null)
    const [note, setNote] = useState('')
    const decide = (u, decision, reason = null) => {
        if (decision === 'rejected' && reason === null) return setRejecting(u)
        router.post(`/admin/users/${u.id}/student`, { decision, note: reason }, { ...opts, onSuccess: () => { setRejecting(null); setNote('') } })
    }
    return (
        <AdminLayout title="Pengguna" subtitle="Kelola pelanggan, admin, dan verifikasi mahasiswa.">
            <Modal open={!!rejecting} onClose={() => setRejecting(null)}>
                <div className="p-6">
                    <p className="pr-10 font-bold text-slate-900">Tolak verifikasi {rejecting?.name}</p>
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Alasan (opsional), mis. NIM tidak cocok dengan email kampus" className="input mt-4 h-24 py-2" />
                    <div className="mt-4 flex justify-end gap-2">
                        <Btn variant="ghost" onClick={() => setRejecting(null)}>Batal</Btn>
                        <Btn variant="dark" onClick={() => decide(rejecting, 'rejected', note)}>Tolak</Btn>
                    </div>
                </div>
            </Modal>
            <Card>
                <div className="mb-5 flex flex-wrap gap-2">
                    <form onSubmit={(e) => { e.preventDefault(); filter() }} className="relative min-w-[16rem] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, email, NIM…" className="input pl-9" />
                    </form>
                    {[['', 'Semua'], ['pending', 'Verifikasi pending'], ['approved', 'Mahasiswa']].map(([v, l]) => (
                        <Btn key={v} variant={(filters.student || '') === v ? 'dark' : 'ghost'} onClick={() => filter({ student: v || undefined })}>{l}</Btn>
                    ))}
                </div>
                <div className="overflow-x-auto">
                    <table className="table-base">
                        <thead><tr><th>Pengguna</th><th>Mahasiswa</th><th>Layanan</th><th>Role</th><th>Status</th><th /></tr></thead>
                        <tbody>
                            {users.data.map((u) => (
                                <tr key={u.id}>
                                    <td>
                                        <p className="font-semibold text-slate-900">{u.name}</p>
                                        <p className="text-xs text-slate-500">{u.email} · {u.phone || '-'} · daftar {fmtDate(u.created_at)}</p>
                                    </td>
                                    <td>
                                        <StatusBadge status={u.student_status} />
                                        {u.nim && (
                                            <p className="mt-1 text-xs text-slate-500">
                                                {u.nim} · {u.campus}<br />
                                                <span className="inline-flex items-center gap-1">{u.campus_email_verified ? <MailCheck className="h-3 w-3 text-emerald-500" /> : <MailX className="h-3 w-3 text-amber-500" />} {u.campus_email}</span>
                                            </p>
                                        )}
                                        {u.student_status === 'pending' && (
                                            <div className="mt-2 flex gap-1">
                                                <Btn size="sm" variant="success" onClick={() => decide(u, 'approved')}><Check className="h-3.5 w-3.5" /> Setujui</Btn>
                                                <Btn size="sm" variant="danger" onClick={() => decide(u, 'rejected')}><X className="h-3.5 w-3.5" /> Tolak</Btn>
                                            </div>
                                        )}
                                        {u.student_status === 'approved' && <button onClick={() => decide(u, 'none')} className="mt-1 block text-xs text-slate-400 hover:text-rose-600">cabut status</button>}
                                    </td>
                                    <td>{u.services_count}</td>
                                    <td>
                                        <select value={u.role} onChange={(e) => router.put(`/admin/users/${u.id}`, { role: e.target.value, is_active: u.is_active }, opts)} className="input h-9 w-32">
                                            <option value="customer">Pelanggan</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                    </td>
                                    <td>
                                        <button onClick={() => router.put(`/admin/users/${u.id}`, { role: u.role, is_active: !u.is_active }, opts)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                            {u.is_active ? 'Aktif' : 'Diblokir'}
                                        </button>
                                    </td>
                                    <td />
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination links={users.links} />
            </Card>
        </AdminLayout>
    )
}
