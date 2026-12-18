import { Link, usePage } from '@inertiajs/react'
import { Check, X, Sparkles, GraduationCap, Briefcase } from 'lucide-react'
import { formatRupiah } from '@/lib/format'
import { useAnimatedNumber } from '@/lib/hooks'
import SpecIcon from '@/Components/SpecIcon'

function Toggle({ value, onChange, options, label }) {
    const idx = options.findIndex((o) => o.value === value)
    return (
        <div className="inline-flex items-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm" role="radiogroup" aria-label={label}>
            <div className="relative grid grid-cols-2">
                <span
                    className="absolute inset-y-0 w-1/2 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30 transition-transform duration-300 ease-out"
                    style={{ transform: `translateX(${idx * 100}%)` }}
                />
                {options.map((o) => {
                    const on = o.value === value
                    return (
                        <button
                            key={o.value}
                            role="radio"
                            aria-checked={on}
                            onClick={() => onChange(o.value)}
                            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors sm:px-6 ${on ? 'text-white' : 'text-slate-600'}`}
                        >
                            {o.icon && <o.icon className="h-4 w-4" />}
                            {o.label}
                            {o.badge && (
                                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold transition-colors ${on ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700'}`}>{o.badge}</span>
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

function Price({ value, suffix }) {
    const animated = useAnimatedNumber(value)
    return (
        <div className="flex items-end gap-1">
            <span className="text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums">{formatRupiah(animated)}</span>
            <span className="mb-1.5 text-sm font-medium text-slate-500">{suffix}</span>
        </div>
    )
}

export const priceOf = (plan, billing, audience) => {
    const s = audience === 'student'
    return billing === 'yearly' ? (s ? plan.yearly_student : plan.yearly) : s ? plan.monthly_student : plan.monthly
}

function PlanCard({ plan, billing, audience }) {
    const yearly = billing === 'yearly'
    const price = priceOf(plan, billing, audience)
    const monthly = audience === 'student' ? plan.monthly_student : plan.monthly
    const fullYear = monthly * 12
    return (
        <div
            className={`reveal relative flex flex-col rounded-3xl bg-white p-7 transition duration-300 hover:-translate-y-2 ${
                plan.popular ? 'border-2 border-indigo-600 shadow-2xl shadow-indigo-600/20 lg:scale-[1.03]' : 'border border-slate-200 hover:shadow-xl hover:shadow-slate-900/5'
            }`}
        >
            {plan.popular && (
                <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-bold text-white shadow-lg shadow-indigo-600/30">
                    <Sparkles className="h-3.5 w-3.5" /> Paling Laris
                </span>
            )}
            <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                {plan.badge && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">{plan.badge}</span>}
            </div>
            <p className="mt-1.5 min-h-[3rem] text-sm text-slate-500">{plan.tagline}</p>

            <div className="mt-6">
                <Price value={price} suffix={yearly ? '/thn' : '/bln'} />
                <div className="mt-2 h-6 text-sm">
                    {yearly ? (
                        <span className="inline-flex items-center gap-2">
                            <span className="text-slate-400 line-through">{formatRupiah(fullYear)}</span>
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Hemat {formatRupiah(fullYear - price)}</span>
                        </span>
                    ) : audience === 'student' ? (
                        <span className="inline-flex items-center gap-2">
                            <span className="text-slate-400 line-through">{formatRupiah(plan.monthly)}</span>
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Harga mahasiswa</span>
                        </span>
                    ) : (
                        <span className="text-slate-500">atau {formatRupiah(plan.yearly)}/thn</span>
                    )}
                </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
                {plan.specs.map((s) => (
                    <div key={s.label} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                        <SpecIcon name={s.icon} className="h-4 w-4 shrink-0 text-indigo-500" /> {s.label}
                    </div>
                ))}
            </div>

            <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-3 text-sm text-slate-700">
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                        {f}
                    </li>
                ))}
            </ul>

            <Link
                href={`/client/order?plan=${plan.slug}&cycle=${billing}`}
                className={`mt-8 w-full rounded-xl py-3.5 text-center font-semibold transition hover:-translate-y-0.5 ${
                    plan.popular
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700'
                        : 'border border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
            >
                Pilih Paket
            </Link>
        </div>
    )
}

function Cell({ v }) {
    if (v === true) return <Check className="mx-auto h-5 w-5 text-emerald-500" strokeWidth={3} />
    if (v === false || v === 0) return <X className="mx-auto h-5 w-5 text-slate-300" />
    return <span className="font-semibold text-slate-800">{v}</span>
}

const lim = (v, unit = '') => (v === -1 || v === undefined || v === null ? 'Unlimited' : v === 0 ? 0 : `${v}${unit}`)

export default function Pricing({ plans, billing, setBilling, audience, setAudience }) {
    const { app } = usePage().props
    const rows = [
        { label: 'Storage', values: plans.map((p) => (p.limits.disk_mb >= 1024 ? `${p.limits.disk_mb / 1024} GB` : `${p.limits.disk_mb} MB`)) },
        { label: 'Domain', values: plans.map((p) => lim(p.limits.domains)) },
        { label: 'Database MariaDB', values: plans.map((p) => lim(p.limits.databases)) },
        { label: 'Akun FTP (chroot)', values: plans.map((p) => lim(p.limits.ftp_accounts)) },
        { label: 'Web Terminal', values: plans.map((p) => !!p.limits.terminal) },
        { label: 'Akses Root', values: plans.map((p) => !!p.limits.root) },
        { label: 'Free SSL', values: plans.map(() => true) },
        { label: 'CS Prioritas', values: plans.map((p) => p.type === 'vps' || p.popular) },
    ]

    return (
        <section id="harga" className="relative py-20 sm:py-28">
            <div className="pointer-events-none absolute left-1/2 top-40 h-96 w-[60rem] max-w-full -translate-x-1/2 rounded-full bg-indigo-200/30 blur-3xl" />
            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="reveal mx-auto max-w-2xl text-center">
                    <p className="font-semibold text-indigo-600">Paket Harga</p>
                    <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Harga jujur, performa profesional</h2>
                    <p className="mt-4 text-lg text-slate-600">Bayar tahunan gratis {app.yearlyFreeMonths} bulan. Mahasiswa terverifikasi dapat harga khusus.</p>
                    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <Toggle
                            label="Tipe pelanggan"
                            value={audience}
                            onChange={setAudience}
                            options={[
                                { value: 'general', label: 'Umum', icon: Briefcase },
                                { value: 'student', label: 'Mahasiswa', icon: GraduationCap },
                            ]}
                        />
                        <Toggle
                            label="Periode tagihan"
                            value={billing}
                            onChange={setBilling}
                            options={[
                                { value: 'monthly', label: 'Bulanan' },
                                { value: 'yearly', label: 'Tahunan', badge: `Gratis ${app.yearlyFreeMonths} bln` },
                            ]}
                        />
                    </div>
                    {audience === 'student' && (
                        <p className="mt-4 text-sm text-slate-500">Harga mahasiswa berlaku setelah verifikasi NIM + email kampus di Client Area.</p>
                    )}
                </div>

                <div className="mt-14 grid items-stretch gap-8 md:grid-cols-3">
                    {plans.map((p) => (
                        <PlanCard key={p.id} plan={p} billing={billing} audience={audience} />
                    ))}
                </div>

                <div className="reveal mt-20">
                    <h3 className="text-center text-2xl font-bold text-slate-900">Perbandingan fitur</h3>
                    <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50">
                                    <th className="px-5 py-4 text-left font-semibold text-slate-500">Fitur</th>
                                    {plans.map((p) => (
                                        <th key={p.id} className={`px-5 py-4 text-center font-bold ${p.popular ? 'text-indigo-700' : 'text-slate-900'}`}>{p.name}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.label} className="border-b border-slate-100 transition last:border-0 hover:bg-indigo-50/40">
                                        <td className="px-5 py-3.5 font-medium text-slate-600">{row.label}</td>
                                        {row.values.map((v, i) => (
                                            <td key={i} className={`px-5 py-3.5 text-center ${plans[i].popular ? 'bg-indigo-50/40' : ''}`}><Cell v={v} /></td>
                                        ))}
                                    </tr>
                                ))}
                                <tr className="bg-slate-50">
                                    <td className="px-5 py-4 font-medium text-slate-600">Harga</td>
                                    {plans.map((p) => (
                                        <td key={p.id} className="px-5 py-4 text-center font-bold text-slate-900">
                                            {formatRupiah(priceOf(p, billing, audience))}
                                            <span className="font-medium text-slate-500">{billing === 'yearly' ? '/thn' : '/bln'}</span>
                                        </td>
                                    ))}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </section>
    )
}
