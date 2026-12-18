import { MousePointerClick, CreditCard, ServerCog, LayoutDashboard } from 'lucide-react'

const STEPS = [
  { icon: MousePointerClick, title: 'Pilih Paket', desc: 'Pilih paket Starter, Bisnis UMKM, atau Slot VPS.' },
  { icon: CreditCard, title: 'Daftar & Bayar', desc: 'Buat akun, pilih subdomain, bayar via QRIS, VA, atau e-wallet.' },
  { icon: ServerCog, title: 'Aktivasi Server', desc: 'Server otomatis disiapkan dan aktif dalam hitungan menit.' },
  { icon: LayoutDashboard, title: 'Masuk Control Panel', desc: 'Kelola file, database, domain, dan backup dari panel.' },
]

export default function HowItWorks() {
  return (
    <section id="cara-kerja" className="bg-slate-50/70 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <p className="font-semibold text-indigo-600">Cara Kerja</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Online dalam 4 langkah mudah</h2>
        </div>
        <ol className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-[12%] right-[12%] top-8 hidden h-0.5 bg-gradient-to-r from-indigo-200 via-indigo-400 to-emerald-300 lg:block" />
          {STEPS.map(({ icon: Icon, title, desc }, i) => (
            <li key={title} className="reveal relative text-center">
              <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-indigo-100 bg-white text-indigo-600 shadow-lg shadow-indigo-900/5 transition duration-300 hover:-translate-y-1 hover:bg-indigo-600 hover:text-white">
                <Icon className="h-7 w-7" />
                <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-xs font-bold text-white ring-4 ring-slate-50">{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mx-auto mt-2 max-w-[16rem] text-slate-600">{desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
