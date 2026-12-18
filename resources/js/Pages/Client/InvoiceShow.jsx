import { useEffect, useRef, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { CreditCard, CheckCircle2, Loader2, ExternalLink, Printer, Clock } from 'lucide-react'
import ClientLayout from '@/Layouts/ClientLayout'
import { Btn, Card, StatusBadge, WhatsAppIcon } from '@/Components/ui'
import { http } from '@/lib/http'
import { cycleLabel, fmtDate, fmtDateTime, formatRupiah, waLink } from '@/lib/format'

function loadSnap(src, clientKey) {
    return new Promise((resolve, reject) => {
        if (window.snap) return resolve(window.snap)
        const s = document.createElement('script')
        s.src = src
        s.dataset.clientKey = clientKey
        s.onload = () => resolve(window.snap)
        s.onerror = () => reject(new Error('Gagal memuat Midtrans Snap.'))
        document.body.appendChild(s)
    })
}

export default function InvoiceShow({ invoice, midtrans }) {
    const { app } = usePage().props
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(null)
    const [waiting, setWaiting] = useState(false)
    const polls = useRef(0)
    const o = invoice.order
    const unpaid = invoice.status === 'unpaid'

    // Setelah bayar di Snap, tunggu webhook Midtrans masuk (cek ulang tiap 3 detik).
    useEffect(() => {
        if (!waiting || !unpaid) return
        const t = setInterval(() => {
            polls.current += 1
            router.reload({ only: ['invoice'] })
            if (polls.current > 20) setWaiting(false)
        }, 3000)
        return () => clearInterval(t)
    }, [waiting, unpaid])

    const payOnline = async () => {
        setBusy(true)
        setError(null)
        try {
            const { token } = await http(`/client/invoices/${invoice.id}/pay`, { method: 'POST' })
            const snap = await loadSnap(midtrans.snapJs, midtrans.clientKey)
            snap.pay(token, {
                onSuccess: () => setWaiting(true),
                onPending: () => setWaiting(true),
                onError: () => setError('Pembayaran gagal. Coba lagi atau bayar manual.'),
                onClose: () => setBusy(false),
            })
        } catch (e) {
            setError(e.message)
        } finally {
            setBusy(false)
        }
    }

    const waText = `Halo Admin ${app.brand}, saya mau konfirmasi pembayaran manual.\n\nInvoice: ${invoice.number}\nNama: ${invoice.customer.name}\nEmail: ${invoice.customer.email}\nPaket: ${invoice.plan} (${cycleLabel(invoice.cycle)})\nTotal: ${formatRupiah(invoice.amount)}\n\nMohon info rekening tujuan. Terima kasih!`

    return (
        <ClientLayout title={`Invoice ${invoice.number}`} heading={`Invoice #${invoice.number}`} subtitle={`Dibuat ${fmtDateTime(invoice.created_at)}`} actions={<StatusBadge status={invoice.status} />}>
            <div className="grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-2" title="Rincian" action={<Btn variant="ghost" size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Cetak</Btn>}>
                    <dl className="grid gap-4 text-sm sm:grid-cols-2">
                        <div><dt className="text-slate-500">Ditagihkan ke</dt><dd className="font-semibold text-slate-900">{invoice.customer.name}<br /><span className="font-normal text-slate-600">{invoice.customer.email}</span></dd></div>
                        <div><dt className="text-slate-500">Order</dt><dd className="font-mono font-semibold text-slate-900">#{o.number} {o.type === 'renew' && '(perpanjangan)'}</dd></div>
                        <div><dt className="text-slate-500">Layanan</dt><dd className="font-semibold text-slate-900">{invoice.plan} · {cycleLabel(o.billing_cycle)}<br /><span className="font-normal text-slate-600">{o.domain}</span></dd></div>
                        <div><dt className="text-slate-500">{unpaid ? 'Jatuh tempo' : 'Dibayar'}</dt><dd className="font-semibold text-slate-900">{unpaid ? fmtDate(invoice.due_at) : fmtDateTime(invoice.paid_at)}{invoice.payment_method && <span className="block font-normal text-slate-600">via {invoice.payment_method}</span>}</dd></div>
                    </dl>
                    <div className="mt-6 rounded-2xl bg-slate-50 p-5">
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between"><dt className="text-slate-600">Harga normal</dt><dd className="font-semibold">{formatRupiah(o.base_amount)}</dd></div>
                            {o.student_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Diskon mahasiswa</dt><dd>-{formatRupiah(o.student_discount)}</dd></div>}
                            {o.cycle_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Gratis {app.yearlyFreeMonths} bulan (tahunan)</dt><dd>-{formatRupiah(o.cycle_discount)}</dd></div>}
                            {o.coupon_discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Kupon {o.coupon}</dt><dd>-{formatRupiah(o.coupon_discount)}</dd></div>}
                            <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><dt className="font-bold text-slate-900">Total</dt><dd className="font-extrabold text-indigo-700">{formatRupiah(invoice.amount)}</dd></div>
                        </dl>
                    </div>
                </Card>

                <Card title={unpaid ? 'Pembayaran' : 'Status'} className="xl:self-start">
                    {invoice.status === 'paid' ? (
                        <div className="text-center">
                            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                            <p className="mt-3 font-bold text-slate-900">Pembayaran diterima</p>
                            <p className="mt-1 text-sm text-slate-500">Layanan kamu sudah aktif.</p>
                            {o.service_id && <Btn as="link" href={`/panel/${o.service_id}`} className="mt-5 w-full">Buka Control Panel <ExternalLink className="h-4 w-4" /></Btn>}
                        </div>
                    ) : unpaid ? (
                        <div className="space-y-3">
                            {waiting && (
                                <p className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700"><Clock className="h-4 w-4 animate-pulse" /> Menunggu konfirmasi pembayaran…</p>
                            )}
                            {midtrans.enabled ? (
                                <>
                                    <Btn size="lg" className="w-full" onClick={payOnline} disabled={busy}>
                                        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />} Bayar Online
                                    </Btn>
                                    <p className="text-center text-xs text-slate-500">QRIS, Virtual Account, e-wallet via Midtrans{midtrans.sandbox && ' (mode sandbox)'}</p>
                                </>
                            ) : (
                                <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800">Pembayaran online belum aktif. Silakan bayar manual via WhatsApp.</p>
                            )}
                            {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
                            <div className="relative py-2 text-center text-xs font-semibold text-slate-400"><span className="bg-white px-2">atau</span><span className="absolute inset-x-0 top-1/2 -z-10 border-t border-slate-200" /></div>
                            <Btn as="a" variant="success" size="lg" className="w-full" href={waLink(app.whatsapp, waText)} target="_blank" rel="noreferrer">
                                <WhatsAppIcon className="h-5 w-5" /> Bayar Manual via WhatsApp
                            </Btn>
                            <p className="text-center text-xs text-slate-500">Admin akan mengonfirmasi dan layanan aktif otomatis.</p>
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">Invoice ini sudah dibatalkan.</p>
                    )}
                </Card>
            </div>
        </ClientLayout>
    )
}
