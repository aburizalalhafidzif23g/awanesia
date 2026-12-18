import { usePage } from '@inertiajs/react'
import { Mail, MapPin, Phone, Headphones } from 'lucide-react'
import { NAV_LINKS } from '@/lib/content'
import { Logo, WhatsAppIcon } from '@/Components/ui'
import { formatRupiah, waLink } from '@/lib/format'

export default function Footer({ minPrice }) {
    const { app } = usePage().props
    const wa = waLink(app.whatsapp, `Halo Admin ${app.brand}, saya butuh bantuan.`)
    const waDisplay = '+' + app.whatsapp.replace(/^(\d{2})(\d{3})(\d{4})(\d+)/, '$1 $2-$3-$4')

    return (
        <footer className="border-t border-slate-200 bg-slate-50">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="relative mb-14 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-500 px-6 py-10 text-center text-white sm:px-12">
                    <div className="bg-grid absolute inset-0 opacity-40" />
                    <div className="relative">
                        <h3 className="text-2xl font-extrabold sm:text-3xl">Siap online-kan bisnis atau proyekmu?</h3>
                        <p className="mx-auto mt-3 max-w-xl text-indigo-100">Mulai dari {formatRupiah(minPrice)}/bulan. Aktif dalam hitungan menit.</p>
                        <a href="#harga" className="mt-6 inline-flex rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-lg transition hover:-translate-y-0.5">Mulai Sekarang</a>
                    </div>
                </div>

                {/* Call center */}
                <div id="kontak" className="mb-14 grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-3 sm:p-8">
                    <div className="flex items-start gap-4 sm:col-span-2">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><Headphones className="h-6 w-6" /></span>
                        <div>
                            <p className="text-lg font-bold text-slate-900">Call Center {app.brand}</p>
                            <p className="mt-1 text-slate-600">Tanya paket, bantuan teknis, atau konfirmasi pembayaran manual. Senin–Sabtu, 08.00–21.00 WIB.</p>
                            <p className="mt-2 flex items-center gap-2 font-semibold text-slate-800"><Phone className="h-4 w-4" /> {waDisplay}</p>
                        </div>
                    </div>
                    <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 self-center rounded-xl bg-emerald-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:-translate-y-0.5 hover:bg-emerald-600">
                        <WhatsAppIcon className="h-5 w-5" /> Chat WhatsApp
                    </a>
                </div>

                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="lg:col-span-2">
                        <Logo />
                        <p className="mt-4 max-w-sm text-slate-600">Web hosting &amp; cloud server terjangkau untuk UMKM, profesional, dan mahasiswa Indonesia.</p>
                    </div>
                    <div>
                        <p className="font-bold text-slate-900">Navigasi</p>
                        <ul className="mt-4 space-y-2.5">
                            {NAV_LINKS.map((l) => (
                                <li key={l.href}><a href={l.href} className="text-slate-600 hover:text-indigo-600">{l.label}</a></li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <p className="font-bold text-slate-900">Kontak</p>
                        <ul className="mt-4 space-y-2.5 text-slate-600">
                            <li><a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-emerald-600"><WhatsAppIcon /> WhatsApp</a></li>
                            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> {app.supportEmail}</li>
                            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Karawang, Indonesia</li>
                        </ul>
                    </div>
                </div>
                <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-sm text-slate-500 sm:flex-row">
                    <p>© {new Date().getFullYear()} {app.brand}. Semua hak dilindungi.</p>
                    <p>Pembayaran aman via Midtrans · QRIS · Virtual Account</p>
                </div>
            </div>
        </footer>
    )
}
