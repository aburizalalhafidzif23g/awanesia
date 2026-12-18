import { router } from '@inertiajs/react'
import { CheckCircle2 } from 'lucide-react'
import AdminLayout from '@/Layouts/AdminLayout'
import { Btn, Card, Pagination, StatusBadge, useConfirm } from '@/Components/ui'
import { fmtDateTime, formatRupiah } from '@/lib/format'

export default function Invoices({ invoices, filters }) {
    const [ask, confirmView] = useConfirm()
    return (
        <AdminLayout title="Invoice" subtitle="Konfirmasi pembayaran manual (transfer / WhatsApp) di sini.">
            {confirmView}
            <Card>
                <div className="mb-5 flex flex-wrap gap-2">
                    {[['', 'Semua'], ['unpaid', 'Belum dibayar'], ['paid', 'Lunas'], ['void', 'Batal']].map(([v, l]) => (
                        <Btn key={v} variant={(filters.status || '') === v ? 'dark' : 'ghost'} onClick={() => router.get('/admin/invoices', v ? { status: v } : {})}>{l}</Btn>
                    ))}
                </div>
                <div className="overflow-x-auto">
                    <table className="table-base">
                        <thead><tr><th>Invoice</th><th>Pelanggan</th><th>Paket</th><th>Jumlah</th><th>Status</th><th>Pembayaran</th><th /></tr></thead>
                        <tbody>
                            {invoices.data.map((i) => (
                                <tr key={i.id}>
                                    <td><p className="font-mono font-semibold text-slate-900">{i.number}</p><p className="text-xs text-slate-500">{fmtDateTime(i.created_at)}</p></td>
                                    <td><p className="font-semibold">{i.user.name}</p><p className="text-xs text-slate-500">{i.user.email}</p></td>
                                    <td>{i.plan}</td>
                                    <td className="font-semibold text-slate-900">{formatRupiah(i.amount)}</td>
                                    <td><StatusBadge status={i.status} /></td>
                                    <td className="text-xs text-slate-500">{i.payment_method ? <>{i.payment_method}<br />{fmtDateTime(i.paid_at)}</> : '-'}</td>
                                    <td className="text-right">
                                        {i.status === 'unpaid' && (
                                            <Btn size="sm" variant="success" onClick={() => ask(`Tandai ${i.number} (${formatRupiah(i.amount)}) LUNAS? Layanan akan langsung aktif.`, () => router.post(`/admin/invoices/${i.id}/mark-paid`, {}, { preserveScroll: true }))}>
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Tandai Lunas
                                            </Btn>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination links={invoices.links} />
            </Card>
        </AdminLayout>
    )
}
