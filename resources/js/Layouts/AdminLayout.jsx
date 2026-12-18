import { Head } from '@inertiajs/react'
import { LayoutDashboard, Users, Package, ShoppingCart, Receipt, TicketPercent, Server } from 'lucide-react'
import AppShell from '@/Components/AppShell'

export default function AdminLayout({ title, subtitle, action, children }) {
    const menu = [
        { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { href: '/admin/users', label: 'Pengguna', icon: Users },
        { href: '/admin/orders', label: 'Order', icon: ShoppingCart },
        { href: '/admin/invoices', label: 'Invoice', icon: Receipt },
        { href: '/admin/services', label: 'Layanan', icon: Server },
        { href: '/admin/plans', label: 'Paket', icon: Package },
        { href: '/admin/coupons', label: 'Kupon & Diskon', icon: TicketPercent },
    ]
    return (
        <AppShell title="Admin" accent="slate" menu={menu} backHref="/client" backLabel="Client Area">
            <Head title={`Admin · ${title}`} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{title}</h1>
                    {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
                </div>
                {action}
            </div>
            <div className="space-y-6">{children}</div>
        </AppShell>
    )
}
