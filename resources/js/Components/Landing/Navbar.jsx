import { useEffect, useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Menu, X, LayoutDashboard, ArrowRight } from 'lucide-react'
import { NAV_LINKS } from '@/lib/content'
import { Logo, WhatsAppIcon } from '@/Components/ui'
import { waLink } from '@/lib/format'

export default function Navbar() {
    const { auth, app } = usePage().props
    const [open, setOpen] = useState(false)
    const [scrolled, setScrolled] = useState(false)
    const panelHref = auth.user ? (auth.user.role === 'admin' ? '/admin' : '/client') : '/login'
    const panelLabel = auth.user ? 'Dashboard' : 'Login Panel'

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8)
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])

    return (
        <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/80 shadow-[0_1px_0_rgb(15_23_42/0.06)] backdrop-blur-lg' : 'bg-transparent'}`}>
            <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <a href="#" aria-label="Beranda"><Logo /></a>

                <ul className="hidden items-center gap-1 lg:flex">
                    {NAV_LINKS.map((l) => (
                        <li key={l.href}>
                            <a href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">{l.label}</a>
                        </li>
                    ))}
                </ul>

                <div className="hidden items-center gap-2 lg:flex">
                    <a href={waLink(app.whatsapp, `Halo Admin ${app.brand}, saya mau tanya soal hosting.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-emerald-600 hover:bg-emerald-50">
                        <WhatsAppIcon /> Call Center
                    </a>
                    <Link href={panelHref} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700">
                        <LayoutDashboard className="h-4 w-4" /> {panelLabel}
                    </Link>
                    <a href="#harga" className="group inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700">
                        Mulai Sekarang <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </a>
                </div>

                <button className="grid h-11 w-11 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Buka menu" aria-expanded={open}>
                    {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
            </nav>

            <div className={`overflow-hidden border-t border-slate-100 bg-white/95 backdrop-blur-lg transition-[max-height,opacity] duration-300 lg:hidden ${open ? 'max-h-[32rem] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 px-4 py-4">
                    {NAV_LINKS.map((l) => (
                        <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">{l.label}</a>
                    ))}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                        <Link href={panelHref} className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700">{panelLabel}</Link>
                        <a href="#harga" onClick={() => setOpen(false)} className="rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white">Mulai Sekarang</a>
                    </div>
                </div>
            </div>
        </header>
    )
}
