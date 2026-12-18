import { Link } from '@inertiajs/react'
import { Receipt } from 'lucide-react'
import ClientLayout from '@/Layouts/ClientLayout'
import { Card, Empty, StatusBadge } from '@/Components/ui'
import { cycleLabel, fmtDate, formatRupiah } from '@/lib/format'

export default function Invoices({ invoices }) {
    return (
        <ClientLayout title="Tagihan" heading="Tagihan & Invoice">
            <Card>
                {invoices.length === 0 ? (
                    <Empty icon={Receipt} title="Belum ada tagihan" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead>
                                <tr><th>Invoice</th><th>Tanggal</th><th>Keterangan</th><th>Jumlah</th><th>Status</th><th /></tr>
                            </thead>
                            <tbody>
                                {invoices.map((i) => (
                                    <tr key={i.id}>
                                        <td className="font-mono font-semibold text-slate-800">#{i.number}</td>
                                        <td>{fmtDate(i.created_at)}</td>
                                        <td>{i.plan} ({cycleLabel(i.cycle)})</td>
                                        <td className="font-semibold text-slate-900">{formatRupiah(i.amount)}</td>
                                        <td><StatusBadge status={i.status} /></td>
                                        <td className="text-right">
                                            <Link href={`/client/invoices/${i.id}`} className="text-sm font-semibold text-indigo-600 hover:underline">{i.status === 'unpaid' ? 'Bayar' : 'Detail'}</Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </ClientLayout>
    )
}
