import { Rocket, ShieldCheck, Database, LayoutDashboard, GitBranch, Headphones } from 'lucide-react'

const ITEMS = [
  { icon: Rocket, title: 'Storage SSD & ZFS', desc: 'Website toko, company profile, sampai proyek skripsi tetap responsif saat diakses pelanggan atau dosen.' },
  { icon: ShieldCheck, title: 'SSL Gratis Otomatis', desc: "Semua domain dan subdomain langsung HTTPS dengan Let's Encrypt, sekali klik." },
  { icon: LayoutDashboard, title: 'Control Panel ala cPanel', desc: 'File Manager, Database, Domain & SSL, FTP, Backup, dan Terminal dalam satu panel.' },
  { icon: Database, title: 'Database MariaDB', desc: 'Buat database dan user dalam hitungan detik, siap untuk Laravel atau WordPress.' },
  { icon: GitBranch, title: 'VPS Root & Docker', desc: 'Slot VPS berbasis LXD dengan akses root, custom port, dan siap Docker.' },
  { icon: Headphones, title: 'Call Center Lokal', desc: 'Tim support berbahasa Indonesia via WhatsApp. CS prioritas untuk paket Bisnis.' },
]

export default function Features() {
  return (
    <section id="fitur" className="bg-slate-50/70 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <p className="font-semibold text-indigo-600">Fitur</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Semua yang kamu butuhkan untuk online</h2>
          <p className="mt-4 text-lg text-slate-600">Fokus ke bisnis dan karyamu, biar urusan server kami yang tangani.</p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="reveal group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
