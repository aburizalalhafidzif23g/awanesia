import { Link } from '@inertiajs/react'
import { Wallet, Users, Server, ShoppingCart, GraduationCap, Receipt } from 'lucide-react'
import AdminLayout from '@/Layouts/AdminLayout'
import { Card, StatusBadge } from '@/Components/ui'
import { fmtDateTime, formatRupiah } from '@/lib/format'

export default function Dashboard({ stats, recentOrders }) {
    const tiles = [
        ['Pendapatan bulan ini', formatRupiah(stats.revenue_month), Wallet, '/admin/invoices?status=paid'],
        ['Pelanggan', stats.customers, Users, '/admin/users'],
        ['Layanan aktif', stats.active_services, Server, '/admin/services?status=active'],
        ['Order pending', stats.pending_orders, ShoppingCart, '/admin/orders?status=pending'],
        ['Invoice belum dibayar', stats.unpaid_invoices, Receipt, '/admin/invoices?status=unpaid'],
        ['Verifikasi mahasiswa', stats.pending_students, GraduationCap, '/admin/users?student=pending'],
    ]
    return (
        <AdminLayout title="Dashboard" subtitle={`Total pendapatan: ${formatRupiah(stats.revenue_total)}`}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {tiles.map(([l, v, Icon, href]) => (
                    <Link key={l} href={href} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                        <Icon className="h-6 w-6 text-indigo-500" />
                        <p className="mt-4 text-2xl font-extrabold text-slate-900">{v}</p>
                        <p className="text-sm font-medium text-slate-500">{l}</p>
                    </Link>
                ))}
            </div>
            <Card title="Order terbaru" action={<Link href="/admin/orders" className="text-sm font-semibold text-indigo-600">Lihat semua →</Link>}>
                <div className="overflow-x-auto">
                    <table className="table-base">
                        <thead><tr><th>Order</th><th>Pelanggan</th><th>Paket</th><th>Total</th><th>Status</th><th>Waktu</th></tr></thead>
                        <tbody>
                            {recentOrders.map((o) => (
                                <tr key={o.id}>
                                    <td className="font-mono font-semibold">{o.number}</td><td>{o.user}</td><td>{o.plan}</td>
                                    <td className="font-semibold">{formatRupiah(o.total)}</td><td><StatusBadge status={o.status} /></td><td>{fmtDateTime(o.created_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AdminLayout>
    )
}
