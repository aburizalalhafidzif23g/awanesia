import { useEffect, useRef, useState } from 'react'
import { Link, useForm, usePage } from '@inertiajs/react'
import { Check, Loader2, TicketPercent, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react'
import ClientLayout from '@/Layouts/ClientLayout'
import { Btn, Card, Field } from '@/Components/ui'
import SpecIcon from '@/Components/SpecIcon'
import { http } from '@/lib/http'
import { cycleLabel, formatRupiah } from '@/lib/format'

export default function Order({ plans, selectedPlanId, cycle: initialCycle, initialQuote, studentStatus }) {
    const { app } = usePage().props
    const { data, setData, post, processing, errors } = useForm({ plan_id: selectedPlanId, cycle: initialCycle, subdomain: '', coupon: '' })
    const [quote, setQuote] = useState(initialQuote)
    const [couponInput, setCouponInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [quoteError, setQuoteError] = useState(null)
    const first = useRef(true)

    const plan = plans.find((p) => p.id === data.plan_id)
    const student = studentStatus === 'approved'

    const refresh = async (coupon = data.coupon) => {
        setLoading(true)
        setQuoteError(null)
        try {
            const q = await http('/client/order/quote', { method: 'POST', body: { plan_id: data.plan_id, cycle: data.cycle, coupon } })
            setQuote(q)
            if (q.coupon_error) setData('coupon', '')
        } catch (e) {
            setQuoteError(e.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (first.current) {
            first.current = false
            return
        }
        refresh()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.plan_id, data.cycle])

    const applyCoupon = async () => {
        const code = couponInput.trim().toUpperCase()
        setData('coupon', code)
        await refresh(code)
    }

    const submit = (e) => {
        e.preventDefault()
        post('/client/order')
    }

    return (
        <ClientLayout title="Order Layanan" heading="Order layanan baru" subtitle="Pilih paket, tentukan subdomain, lalu bayar.">
            <form onSubmit={submit} className="grid gap-6 xl:grid-cols-3">
                <div className="space-y-6 xl:col-span-2">
                    <Card title="1. Pilih paket">
                        <div className="grid gap-3 md:grid-cols-3">
                            {plans.map((p) => {
                                const on = p.id === data.plan_id
                                const price = data.cycle === 'yearly' ? (student ? p.yearly_student : p.yearly) : student ? p.monthly_student : p.monthly
                                return (
                                    <button
                                        type="button"
                                        key={p.id}
                                        onClick={() => setData('plan_id', p.id)}
                                        className={`relative rounded-2xl border-2 p-4 text-left transition ${on ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 hover:border-indigo-200'}`}
                                    >
                                        {p.popular && <Sparkles className="absolute right-3 top-3 h-4 w-4 text-indigo-500" />}
                                        <p className="font-bold text-slate-900">{p.name}</p>
                                        <p className="mt-1 text-lg font-extrabold text-indigo-700">{formatRupiah(price)}<span className="text-xs font-medium text-slate-500">/{data.cycle === 'yearly' ? 'thn' : 'bln'}</span></p>
                                        <ul className="mt-3 space-y-1.5">
                                            {p.specs.map((s) => (
                                                <li key={s.label} className="flex items-center gap-2 text-xs font-medium text-slate-600"><SpecIcon name={s.icon} className="h-3.5 w-3.5 text-indigo-500" /> {s.label}</li>
                                            ))}
                                        </ul>
                                        {on && <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-indigo-600 text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                                    </button>
                                )
                            })}
                        </div>
                        {errors.plan_id && <p className="mt-2 text-sm text-rose-600">{errors.plan_id}</p>}
                    </Card>

                    <Card title="2. Periode tagihan">
                        <div className="grid gap-3 sm:grid-cols-2">
                            {['monthly', 'yearly'].map((c) => (
                                <button type="button" key={c} onClick={() => setData('cycle', c)} className={`rounded-2xl border-2 p-4 text-left transition ${data.cycle === c ? 'border-indigo-600 bg-indigo-50/50' : 'border-slate-200 hover:border-indigo-200'}`}>
                                    <p className="font-bold text-slate-900">{cycleLabel(c)}</p>
                                    <p className="text-sm text-slate-500">{c === 'yearly' ? `Bayar 10 bulan, gratis ${app.yearlyFreeMonths} bulan` : 'Fleksibel, perpanjang tiap bulan'}</p>
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Card title="3. Subdomain" subtitle="Bisa tambah domain sendiri nanti dari control panel (paket Bisnis & VPS).">
                        <Field error={errors.subdomain}>
                            <div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
                                <input
                                    value={data.subdomain}
                                    onChange={(e) => setData('subdomain', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                                    placeholder="tokoku"
                                    maxLength={30}
                                    className="h-12 min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3.5 text-base outline-none focus:ring-0"
                                    required
                                />
                                <span className="truncate pr-3.5 text-sm font-semibold text-slate-400">.{app.domain}</span>
                            </div>
                        </Field>
                    </Card>
                </div>

                <div className="xl:sticky xl:top-24 xl:self-start">
                    <Card title="Ringkasan">
                        {plan && (
                            <p className="mb-4 text-sm text-slate-600">
                                <span className="font-bold text-slate-900">{plan.name}</span> · {cycleLabel(data.cycle)}
                            </p>
                        )}
                        {!student && (
                            <Link href="/client/profile" className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700">
                                <GraduationCap className="h-4 w-4 shrink-0" /> Mahasiswa? Verifikasi dulu untuk harga khusus →
                            </Link>
                        )}
                        {quote && (
                            <dl className={`space-y-2 text-sm transition ${loading ? 'opacity-50' : ''}`}>
                                <div className="flex justify-between"><dt className="text-slate-500">Harga normal ({quote.months} bln)</dt><dd className="font-semibold">{formatRupiah(quote.base)}</dd></div>
                                {quote.student_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Diskon mahasiswa</dt><dd>-{formatRupiah(quote.student_discount)}</dd></div>}
                                {quote.cycle_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Gratis {app.yearlyFreeMonths} bulan</dt><dd>-{formatRupiah(quote.cycle_discount)}</dd></div>}
                                {quote.coupon_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Kupon {quote.coupon}</dt><dd>-{formatRupiah(quote.coupon_discount)}</dd></div>}
                                <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><dt className="font-bold text-slate-900">Total</dt><dd className="font-extrabold text-indigo-700">{formatRupiah(quote.total)}</dd></div>
                            </dl>
                        )}

                        <div className="mt-5">
                            <span className="label">Kode kupon</span>
                            <div className="flex gap-2">
                                <span className="relative flex-1">
                                    <TicketPercent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="PROMO" className="input pl-9 uppercase" />
                                </span>
                                <Btn variant="ghost" onClick={applyCoupon} disabled={!couponInput || loading}>Pakai</Btn>
                            </div>
                            {quote?.coupon_error && <p className="mt-1.5 text-xs font-medium text-rose-600">{quote.coupon_error}</p>}
                            {quote?.coupon && <p className="mt-1.5 text-xs font-medium text-emerald-600">Kupon {quote.coupon} dipakai.</p>}
                            {errors.coupon && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.coupon}</p>}
                            {quoteError && <p className="mt-1.5 text-xs font-medium text-rose-600">{quoteError}</p>}
                        </div>

                        <button disabled={processing || loading || !data.subdomain} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 disabled:opacity-60">
                            {processing ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />} Buat Order & Bayar
                        </button>
                        <p className="mt-3 text-center text-xs text-slate-500">Bayar via QRIS, Virtual Account, e-wallet, atau manual via WhatsApp.</p>
                    </Card>
                </div>
            </form>
        </ClientLayout>
    )
}
