import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, usePage } from '@inertiajs/react'
import { Cloud, CheckCircle2, AlertCircle, X } from 'lucide-react'

export function Logo({ dark = false, size = 'md', className = '' }) {
    const { app } = usePage().props
    const box = size === 'lg' ? 'h-10 w-10' : 'h-9 w-9'
    return (
        <span className={`flex items-center gap-2 font-extrabold ${dark ? 'text-white' : 'text-slate-900'} ${className}`}>
            <span className={`grid ${box} place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-500/30`}>
                <Cloud className="h-5 w-5" />
            </span>
            <span className={size === 'lg' ? 'text-xl' : 'text-lg tracking-tight'}>{app.brand}</span>
        </span>
    )
}

export const Card = ({ title, subtitle, action, children, className = '' }) => (
    <section className={`rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 ${className}`}>
        {(title || action) && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
                </div>
                {action}
            </div>
        )}
        {children}
    </section>
)

const BTN = {
    primary: 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700',
    ghost: 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700',
    danger: 'text-rose-600 hover:bg-rose-50',
    success: 'bg-emerald-500 text-white hover:bg-emerald-600',
    dark: 'bg-slate-900 text-white hover:bg-slate-800',
}

export function Btn({ variant = 'primary', as, className = '', size = 'md', ...p }) {
    const cls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
        size === 'lg' ? 'h-12 px-6' : size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm'
    } ${BTN[variant]} ${className}`
    if (as === 'link') return <Link {...p} className={cls} />
    if (as === 'a') return <a {...p} className={cls} />
    return <button type="button" {...p} className={cls} />
}

export function Field({ label, error, hint, children, className = '' }) {
    return (
        <label className={`block ${className}`}>
            {label && <span className="label">{label}</span>}
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
            {error && <span className="mt-1 block text-xs font-medium text-rose-600">{error}</span>}
        </label>
    )
}

const STATUS = {
    active: ['Aktif', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    paid: ['Lunas', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    approved: ['Terverifikasi', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    pending: ['Menunggu', 'bg-amber-50 text-amber-700 ring-amber-200'],
    unpaid: ['Belum dibayar', 'bg-amber-50 text-amber-700 ring-amber-200'],
    suspended: ['Ditangguhkan', 'bg-rose-50 text-rose-700 ring-rose-200'],
    rejected: ['Ditolak', 'bg-rose-50 text-rose-700 ring-rose-200'],
    cancelled: ['Dibatalkan', 'bg-slate-100 text-slate-600 ring-slate-200'],
    void: ['Batal', 'bg-slate-100 text-slate-600 ring-slate-200'],
    terminated: ['Dihentikan', 'bg-slate-100 text-slate-600 ring-slate-200'],
    none: ['Belum diajukan', 'bg-slate-100 text-slate-600 ring-slate-200'],
}

export function StatusBadge({ status }) {
    const [label, cls] = STATUS[status] || [status, 'bg-slate-100 text-slate-600 ring-slate-200']
    return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${cls}`}>{label}</span>
}

/** Toast dari flash session Laravel (success / error). */
export function Flash() {
    const { flash, errors } = usePage().props
    const [items, setItems] = useState([])
    useEffect(() => {
        const next = []
        if (flash?.success) next.push({ id: Math.random(), type: 'ok', text: flash.success })
        if (flash?.error) next.push({ id: Math.random(), type: 'err', text: flash.error })
        if (!flash?.error && errors && Object.keys(errors).length > 1) next.push({ id: Math.random(), type: 'err', text: 'Periksa kembali isian form.' })
        if (!next.length) return
        setItems((i) => [...i, ...next])
        const t = setTimeout(() => setItems((i) => i.filter((x) => !next.includes(x))), 6000)
        return () => clearTimeout(t)
    }, [flash, errors])

    return (
        <div className="pointer-events-none fixed left-1/2 top-20 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2">
            {items.map((t) => (
                <div key={t.id} className={`pointer-events-auto flex animate-pop-in items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${t.type === 'ok' ? 'bg-slate-900' : 'bg-rose-600'}`}>
                    {t.type === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span className="flex-1 break-words">{t.text}</span>
                    <button onClick={() => setItems((i) => i.filter((x) => x.id !== t.id))} aria-label="Tutup"><X className="h-4 w-4 opacity-70" /></button>
                </div>
            ))}
        </div>
    )
}

export function Pagination({ links }) {
    if (!links || links.length <= 3) return null
    return (
        <nav className="mt-5 flex flex-wrap gap-1">
            {links.map((l, i) => (
                <Link
                    key={i}
                    href={l.url || '#'}
                    preserveScroll
                    className={`grid h-9 min-w-9 place-items-center rounded-lg px-3 text-sm font-semibold ${l.active ? 'bg-indigo-600 text-white' : l.url ? 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-indigo-600' : 'pointer-events-none text-slate-300'}`}
                >
                    <span dangerouslySetInnerHTML={{ __html: l.label.replace('&laquo; Previous', '‹').replace('Next &raquo;', '›') }} />
                </Link>
            ))}
        </nav>
    )
}

export const Empty = ({ icon: Icon, title, children }) => (
    <div className="rounded-2xl border border-dashed border-slate-200 px-6 py-10 text-center">
        {Icon && <Icon className="mx-auto h-8 w-8 text-slate-300" />}
        <p className="mt-3 font-semibold text-slate-700">{title}</p>
        {children && <div className="mt-1 text-sm text-slate-500">{children}</div>}
    </div>
)

export const WhatsAppIcon = ({ className = 'h-4 w-4' }) => (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden="true">
        <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zM20.4 3.6C18.2 1.3 15.2 0 12 0 5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12 0-3.2-1.3-6.2-3.6-8.3z" />
    </svg>
)

/** Konfirmasi sederhana tanpa window.confirm (biar konsisten di semua browser). */
export function useConfirm() {
    const [state, setState] = useState(null)
    const ask = (text, onYes) => setState({ text, onYes })
    const view = state && createPortal(
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={() => setState(null)}>
            <div className="w-full max-w-sm animate-pop-in rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <p className="font-semibold text-slate-900">{state.text}</p>
                <div className="mt-6 flex justify-end gap-2">
                    <Btn variant="ghost" onClick={() => setState(null)}>Batal</Btn>
                    <Btn variant="dark" onClick={() => { state.onYes(); setState(null) }}>Ya, lanjutkan</Btn>
                </div>
            </div>
        </div>,
        document.body,
    )
    return [ask, view]
}
