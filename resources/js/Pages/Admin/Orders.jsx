import { Link, router } from '@inertiajs/react'
import AdminLayout from '@/Layouts/AdminLayout'
import { Btn, Card, Pagination, StatusBadge, useConfirm } from '@/Components/ui'
import { cycleLabel, fmtDateTime, formatRupiah } from '@/lib/format'

export default function Orders({ orders, filters }) {
    const [ask, confirmView] = useConfirm()
    return (
        <AdminLayout title="Order">
            {confirmView}
            <Card>
                <div className="mb-5 flex flex-wrap gap-2">
                    {[['', 'Semua'], ['pending', 'Pending'], ['paid', 'Lunas'], ['cancelled', 'Batal']].map(([v, l]) => (
                        <Btn key={v} variant={(filters.status || '') === v ? 'dark' : 'ghost'} onClick={() => router.get('/admin/orders', v ? { status: v } : {})}>{l}</Btn>
                    ))}
                </div>
                <div className="overflow-x-auto">
                    <table className="table-base">
                        <thead><tr><th>Order</th><th>Pelanggan</th><th>Layanan</th><th>Total</th><th>Status</th><th /></tr></thead>
                        <tbody>
                            {orders.data.map((o) => (
                                <tr key={o.id}>
                                    <td><p className="font-mono font-semibold text-slate-900">{o.number}</p><p className="text-xs text-slate-500">{fmtDateTime(o.created_at)} {o.type === 'renew' && '· perpanjangan'}</p></td>
                                    <td><p className="font-semibold">{o.user.name}</p><p className="text-xs text-slate-500">{o.user.email}</p></td>
                                    <td><p>{o.plan} · {cycleLabel(o.cycle)}</p><p className="text-xs text-slate-500">{o.domain}</p></td>
                                    <td>
                                        <p className="font-semibold text-slate-900">{formatRupiah(o.total)}</p>
                                        {o.discount > 0 && <p className="text-xs text-emerald-600">diskon {formatRupiah(o.discount)}{o.coupon && ` · ${o.coupon}`}</p>}
                                    </td>
                                    <td><StatusBadge status={o.status} /></td>
                                    <td className="whitespace-nowrap text-right">
                                        {o.invoice_id && <Link href={`/client/invoices/${o.invoice_id}`} className="mr-2 text-xs font-semibold text-indigo-600">Invoice</Link>}
                                        {o.status === 'pending' && <Btn size="sm" variant="danger" onClick={() => ask(`Batalkan order ${o.number}?`, () => router.post(`/admin/orders/${o.id}/cancel`, {}, { preserveScroll: true }))}>Batalkan</Btn>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination links={orders.links} />
            </Card>
        </AdminLayout>
    )
}
