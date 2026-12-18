import { useState } from 'react'
import { Link, router, usePage } from '@inertiajs/react'
import { Server, ExternalLink, CalendarClock, PlusCircle, AlertTriangle, GraduationCap, RefreshCw, LifeBuoy, Receipt } from 'lucide-react'
import ClientLayout from '@/Layouts/ClientLayout'
import { Btn, Card, Empty, StatusBadge, WhatsAppIcon } from '@/Components/ui'
import SpecIcon from '@/Components/SpecIcon'
import { cycleLabel, fmtDate, formatRupiah, waLink } from '@/lib/format'

function ServiceCard({ s }) {
    const [cycle, setCycle] = useState(s.billing_cycle)
    const daysLeft = s.expires_at ? Math.ceil((new Date(s.expires_at) - Date.now()) / 86400000) : null
    return (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Server className="h-6 w-6" /></span>
                    <div>
                        <p className="text-lg font-bold text-slate-900">{s.domain}</p>
                        <p className="text-sm text-slate-500">{s.plan.name} · {cycleLabel(s.billing_cycle)} · user <span className="font-mono">{s.username}</span></p>
                    </div>
                </div>
                <StatusBadge status={s.status} />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {s.plan.specs.map((sp) => (
                    <div key={sp.label} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700">
                        <SpecIcon name={sp.icon} className="h-4 w-4 shrink-0 text-indigo-500" /> {sp.label}
                    </div>
                ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className={`flex items-center gap-2 text-sm ${daysLeft !== null && daysLeft <= 7 ? 'font-semibold text-amber-700' : 'text-slate-500'}`}>
                    <CalendarClock className="h-4 w-4 shrink-0" /> Berlaku hingga {fmtDate(s.expires_at)}
                    {daysLeft !== null && daysLeft <= 7 && ` (${daysLeft} hari lagi)`}
                </p>
                <div className="flex flex-wrap gap-2">
                    <span className="flex items-center gap-1 rounded-xl border border-slate-200 p-1">
                        <select value={cycle} onChange={(e) => setCycle(e.target.value)} className="h-8 rounded-lg border-0 bg-transparent pr-7 text-sm font-semibold text-slate-700 focus:ring-0">
                            <option value="monthly">1 bulan</option>
                            <option value="yearly">1 tahun</option>
                        </select>
                        <Btn size="sm" variant="ghost" onClick={() => router.post(`/client/services/${s.id}/renew`, { cycle })}><RefreshCw className="h-3.5 w-3.5" /> Perpanjang</Btn>
                    </span>
                    {s.status === 'active' && (
                        <Btn as="link" href={`/panel/${s.id}`}>Buka Control Panel <ExternalLink className="h-4 w-4" /></Btn>
                    )}
                </div>
            </div>
        </section>
    )
}

export default function Dashboard({ services, unpaidInvoices, studentStatus }) {
    const { auth, app } = usePage().props
    return (
        <ClientLayout
            title="Dashboard"
            heading={`Halo, ${auth.user.name.split(' ')[0]}!`}
            subtitle="Ringkasan layanan dan tagihan kamu."
            actions={<Btn as="link" href="/client/order"><PlusCircle className="h-4 w-4" /> Order Layanan</Btn>}
        >
            <div className="space-y-6">
                {unpaidInvoices.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                        <p className="flex items-center gap-2 font-bold text-amber-800"><AlertTriangle className="h-5 w-5" /> {unpaidInvoices.length} tagihan menunggu pembayaran</p>
                        <div className="mt-3 space-y-2">
                            {unpaidInvoices.map((i) => (
                                <Link key={i.id} href={`/client/invoices/${i.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-amber-200 hover:ring-amber-400">
                                    <span className="font-mono font-semibold text-slate-800">#{i.number}</span>
                                    <span className="text-slate-600">{i.plan}</span>
                                    <span className="font-bold text-slate-900">{formatRupiah(i.amount)}</span>
                                    <span className="font-semibold text-indigo-600">Bayar →</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {services.length === 0 ? (
                    <Card>
                        <Empty icon={Server} title="Belum ada layanan">
                            Pilih paket dan aktifkan hosting pertamamu dalam hitungan menit.
                            <div className="mt-4"><Btn as="link" href="/client/order">Lihat Paket</Btn></div>
                        </Empty>
                    </Card>
                ) : (
                    services.map((s) => <ServiceCard key={s.id} s={s} />)
                )}

                <section className="grid gap-4 sm:grid-cols-3">
                    {studentStatus !== 'approved' ? (
                        <Link href="/client/profile" className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><GraduationCap className="h-5 w-5" /></span>
                            <span>
                                <span className="block font-bold text-slate-900">Harga Mahasiswa</span>
                                <span className="block text-sm text-slate-500">{studentStatus === 'pending' ? 'Pengajuan sedang ditinjau' : 'Verifikasi NIM & email kampus'}</span>
                            </span>
                        </Link>
                    ) : (
                        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                            <GraduationCap className="h-6 w-6 text-emerald-600" />
                            <span className="text-sm font-semibold text-emerald-800">Status mahasiswa terverifikasi. Harga khusus aktif.</span>
                        </div>
                    )}
                    <Link href="/client/invoices" className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Receipt className="h-5 w-5" /></span>
                        <span><span className="block font-bold text-slate-900">Riwayat Tagihan</span><span className="block text-sm text-slate-500">Invoice & status pembayaran</span></span>
                    </Link>
                    <a href={waLink(app.whatsapp, `Halo Admin ${app.brand}, saya ${auth.user.name} (${auth.user.email}) butuh bantuan.`)} target="_blank" rel="noreferrer" className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><LifeBuoy className="h-5 w-5" /></span>
                        <span><span className="block font-bold text-slate-900">Butuh Bantuan?</span><span className="flex items-center gap-1 text-sm text-slate-500"><WhatsAppIcon className="h-3.5 w-3.5" /> Call center WhatsApp</span></span>
                    </a>
                </section>
            </div>
        </ClientLayout>
    )
}
