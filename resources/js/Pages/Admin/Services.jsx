import { Link, router } from '@inertiajs/react'
import AdminLayout from '@/Layouts/AdminLayout'
import { Btn, Card, Pagination, StatusBadge, useConfirm } from '@/Components/ui'
import { cycleLabel, fmtDate } from '@/lib/format'

export default function Services({ services, filters }) {
    const [ask, confirmView] = useConfirm()
    const act = (s, action, text) => ask(text, () => router.post(`/admin/services/${s.id}/${action}`, {}, { preserveScroll: true }))
    return (
        <AdminLayout title="Layanan" subtitle="Semua akun hosting/VPS pelanggan.">
            {confirmView}
            <Card>
                <div className="mb-5 flex flex-wrap gap-2">
                    {[['', 'Semua'], ['active', 'Aktif'], ['pending', 'Pending'], ['suspended', 'Ditangguhkan'], ['terminated', 'Dihentikan']].map(([v, l]) => (
                        <Btn key={v} variant={(filters.status || '') === v ? 'dark' : 'ghost'} onClick={() => router.get('/admin/services', v ? { status: v } : {})}>{l}</Btn>
                    ))}
                </div>
                <div className="overflow-x-auto">
                    <table className="table-base">
                        <thead><tr><th>Domain</th><th>Pelanggan</th><th>Paket</th><th>Berlaku s/d</th><th>Status</th><th /></tr></thead>
                        <tbody>
                            {services.data.map((s) => (
                                <tr key={s.id}>
                                    <td><p className="font-semibold text-slate-900">{s.domain}</p><p className="font-mono text-xs text-slate-500">{s.username} · driver {s.driver}</p></td>
                                    <td><p className="font-semibold">{s.user.name}</p><p className="text-xs text-slate-500">{s.user.email}</p></td>
                                    <td>{s.plan} · {cycleLabel(s.cycle)}</td>
                                    <td>{fmtDate(s.expires_at)}</td>
                                    <td><StatusBadge status={s.status} /></td>
                                    <td className="whitespace-nowrap text-right">
                                        {s.status === 'active' && <Link href={`/panel/${s.id}`} className="mr-2 text-xs font-semibold text-indigo-600">Panel</Link>}
                                        {s.status === 'pending' && <Btn size="sm" onClick={() => act(s, 'provision', `Jalankan provisioning untuk ${s.domain}?`)}>Provision</Btn>}
                                        {s.status === 'active' && <Btn size="sm" variant="ghost" onClick={() => act(s, 'suspend', `Tangguhkan ${s.domain}?`)}>Suspend</Btn>}
                                        {s.status === 'suspended' && <Btn size="sm" variant="ghost" onClick={() => act(s, 'unsuspend', `Aktifkan lagi ${s.domain}?`)}>Unsuspend</Btn>}
                                        {s.status !== 'terminated' && <Btn size="sm" variant="danger" onClick={() => act(s, 'terminate', `HAPUS PERMANEN akun ${s.domain} beserta semua file? Tidak bisa dibatalkan.`)}>Terminate</Btn>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination links={services.links} />
            </Card>
        </AdminLayout>
    )
}
