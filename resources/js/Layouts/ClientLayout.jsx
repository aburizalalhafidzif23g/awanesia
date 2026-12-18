import { Head, usePage } from '@inertiajs/react'
import { LayoutDashboard, Receipt, UserRound, PlusCircle, ShieldCheck } from 'lucide-react'
import AppShell from '@/Components/AppShell'
import ChatWidget from '@/Components/ChatWidget'

export default function ClientLayout({ title, heading, subtitle, actions, children }) {
    const { auth } = usePage().props
    const menu = [
        { href: '/client', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { href: '/client/order', label: 'Order Baru', icon: PlusCircle },
        { href: '/client/invoices', label: 'Tagihan', icon: Receipt },
        { href: '/client/profile', label: 'Profil', icon: UserRound },
    ]
    if (auth.user?.role === 'admin') menu.push({ href: '/admin', label: 'Admin Panel', icon: ShieldCheck })

    return (
        <AppShell title="Client Area" menu={menu}>
            <Head title={title} />
            {(heading || actions) && (
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{heading}</h1>
                        {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
            <ChatWidget />
        </AppShell>
    )
}
