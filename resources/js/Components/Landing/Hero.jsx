import { usePage } from '@inertiajs/react'
import { formatRupiah } from '@/lib/format'
import { ArrowRight, GraduationCap, ShieldCheck, Zap, Server, Activity, Cpu, HardDrive, Globe } from 'lucide-react'

function StatBar({ label, value, color, icon: Icon }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
        <span className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" /> {label}</span>
        <span className="text-slate-700">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full animate-bar rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export default function Hero({ plans = [] }) {
  const { app } = usePage().props
  const minUmum = Math.min(...plans.map((p) => p.monthly))
  const minMhs = Math.min(...plans.map((p) => p.monthly_student))
  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 lg:pb-28">
      <div className="bg-grid pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[480px] w-[780px] -translate-x-1/2 animate-glow rounded-full bg-indigo-400/25 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -right-24 h-72 w-72 animate-glow rounded-full bg-emerald-300/30 blur-3xl [animation-delay:2s]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:text-sm">
            <GraduationCap className="h-4 w-4" /> Harga khusus mahasiswa · mulai {formatRupiah(minMhs)}/bln
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Hosting &amp; cloud server{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">untuk bisnis, karier, dan kampusmu</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            {app.brand} bantu UMKM, profesional, dan mahasiswa online dalam hitungan menit. Mulai {formatRupiah(minUmum)}/bulan, lengkap dengan SSL gratis, database MariaDB, web terminal, dan control panel ala cPanel.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#harga"
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-xl shadow-indigo-600/30 transition hover:-translate-y-0.5 hover:bg-indigo-700"
            >
              Lihat Paket Harga <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </a>
            <a
              href="#cara-kerja"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              Cara Kerjanya
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
            <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> SSL gratis</span>
            <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-amber-500" /> Aktivasi instan</span>
            <span className="flex items-center gap-2"><Server className="h-4 w-4 text-indigo-500" /> Storage SSD & ZFS</span>
          </div>
        </div>

        {/* Kartu ilustrasi status server */}
        <div className="relative animate-fade-up [animation-delay:.15s]">
          <div className="animate-float">
            <div className="relative mx-auto max-w-md rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-2xl shadow-indigo-900/10 backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Server className="h-5 w-5" /></span>
                  <div>
                    <p className="font-bold text-slate-900">toko-batik-sari</p>
                    <p className="text-xs text-slate-500">Karawang · Bisnis UMKM</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  AKTIF
                </span>
              </div>

              <div className="mt-6 space-y-4">
                <StatBar label="CPU" value={32} color="bg-indigo-500" icon={Cpu} />
                <StatBar label="RAM" value={58} color="bg-blue-500" icon={Activity} />
                <StatBar label="Storage" value={21} color="bg-emerald-500" icon={HardDrive} />
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[
                  ['99.9%', 'Uptime'],
                  ['42ms', 'Respon'],
                  ['3', 'Domain'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-xl bg-slate-50 py-3">
                    <p className="font-bold text-slate-900">{v}</p>
                    <p className="text-xs text-slate-500">{l}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-300">
                <p><span className="text-emerald-400">$</span> git push awanesia main</p>
                <p className="text-slate-500">→ Building… done in 8.2s</p>
                <p className="text-emerald-400">✓ Deployed ke https://batiksari.{app.domain}</p>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-2 hidden items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl sm:flex">
            <Globe className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs text-slate-500">SSL</p>
              <p className="text-sm font-bold text-slate-900">Terpasang otomatis</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
