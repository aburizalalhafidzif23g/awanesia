import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { Cloud, LogOut, Menu, X, ArrowLeft } from 'lucide-react'
import ChatWidget from './ChatWidget'
import { Flash } from './ui'

// Kerangka halaman aplikasi (Client Area, Control Panel, Admin): topbar + sidebar.
// menu: [{ href, label, icon, match }] — match = prefix URL untuk status aktif.
export default function AppShell({ title, accent = 'indigo', menu, backHref = '/', backLabel = 'Beranda', children, footer }) {
    const { url, props } = usePage()
    const { auth, app } = props
    const [open, setOpen] = useState(false)
    const activeCls = accent === 'slate' ? 'bg-slate-900 text-white' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
    const path = url.split('?')[0]
    const isActive = (m) => (m.exact ? path === m.href : path === m.href || path.startsWith((m.match || m.href) + '/') || path === (m.match || m.href))

    const Nav = (
        <nav className="space-y-1">
            {menu.map((m) => (
                <Link
                    key={m.href}
                    href={m.href}
                    onClick={() => setOpen(false)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive(m) ? activeCls : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <m.icon className="h-4 w-4" /> {m.label}
                    {m.count > 0 && <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">{m.count}</span>}
                </Link>
            ))}
        </nav>
    )

    const first = auth.user?.name?.split(' ')[0]

    return (
        <div className="min-h-screen bg-slate-50">
            <Flash />
            <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/90 backdrop-blur-lg">
                <div className="flex h-full items-center gap-3 px-4 sm:px-6 lg:gap-0 lg:pl-0 lg:pr-8">
                    <button className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
                        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                    <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-slate-900 lg:w-64 lg:px-4">
                        <span className={`grid h-9 w-9 place-items-center rounded-xl text-white ${accent === 'slate' ? 'bg-slate-900' : 'bg-gradient-to-br from-indigo-600 to-blue-500'}`}>
                            <Cloud className="h-5 w-5" />
                        </span>
                        <span className="hidden sm:inline">{app.brand}</span>
                    </Link>
                    <span className="truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 lg:ml-8">{title}</span>
                    <div className="ml-auto flex shrink-0 items-center gap-2 pl-3">
                        {first && (
                            <span className="hidden items-center gap-2 text-sm font-semibold text-slate-700 sm:flex">
                                <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{first.slice(0, 1).toUpperCase()}</span>
                                {first}
                            </span>
                        )}
                        {auth.user && (
                            <button onClick={() => router.post('/logout')} aria-label="Keluar" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Keluar</span>
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Desktop: sidebar menempel di kiri layar, tepat di bawah topbar (h-16). */}
            <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-64 flex-col gap-6 overflow-y-auto border-r border-slate-200 bg-white p-4 lg:flex">
                {Nav}
                {footer}
                <Link href={backHref} className="flex items-center gap-2 px-3.5 text-sm font-semibold text-slate-500 hover:text-indigo-600">
                    <ArrowLeft className="h-4 w-4" /> {backLabel}
                </Link>
            </aside>

            {/* Mobile: menu hamburger */}
            {open && (
                <div className="fixed inset-0 top-16 z-20 bg-slate-900/30 lg:hidden" onClick={() => setOpen(false)}>
                    <div className="h-full w-72 animate-fade-in space-y-6 overflow-y-auto bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
                        {Nav}
                        {footer}
                        <Link href={backHref} className="flex items-center gap-2 px-3.5 text-sm font-semibold text-slate-500">
                            <ArrowLeft className="h-4 w-4" /> {backLabel}
                        </Link>
                    </div>
                </div>
            )}

            {/* pb-24: ruang kosong supaya kartu terbawah tidak tertutup tombol chat */}
            <div className="lg:pl-64">
                <main className="mx-auto min-w-0 max-w-7xl animate-fade-up px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
            </div>

            <ChatWidget compact />
        </div>
    )
}
