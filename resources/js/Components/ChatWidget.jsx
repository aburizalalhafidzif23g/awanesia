import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MessageCircle, X, Send, Headphones } from 'lucide-react'
import { usePage } from '@inertiajs/react'
import { formatRupiah } from '@/lib/format'
import { WhatsAppIcon } from '@/Components/ui'

const QUICK = ['Bedanya paket apa saja?', 'Cara bayarnya gimana?', 'Bisa untuk Laravel?', 'Ada diskon mahasiswa?']

function replyFor(text, plan) {
  const t = text.toLowerCase()
  if (/(beda|paket|pilih|rekomen)/.test(t))
    return 'Starter cocok untuk 1 website (1 GB SSD, 2 database). Bisnis UMKM untuk toko/company profile (5 GB, 3 domain, 3 FTP, CS prioritas). Slot VPS untuk yang butuh root, Docker, dan custom port. 😊'
  if (/(bayar|qris|transfer|pembayaran|va|virtual)/.test(t))
    return 'Bayar online via Midtrans: QRIS, Virtual Account bank, dan e-wallet, otomatis aktif. Bisa juga transfer manual lalu konfirmasi ke WhatsApp admin.'
  if (/(laravel|node|python|wordpress|react|php|django|docker)/.test(t))
    return 'Bisa! Shared hosting mendukung PHP/Laravel/WordPress + MariaDB. Untuk Node.js, Python, atau Docker pilih Slot VPS dengan akses root.'
  if (/(diskon|promo|murah|hemat|mahasiswa|kupon)/.test(t))
    return 'Mahasiswa dapat harga khusus setelah verifikasi NIM + email kampus. Bayar tahunan gratis 2 bulan. Ada juga kode kupon promo, tanya admin ya!'
  if (plan) return `Siap! Kamu sedang melihat paket ${plan.name}. Ada yang mau ditanyakan? Atau lanjut ke WhatsApp admin biar lebih cepat.`
  return 'Terima kasih, pesanmu sudah diterima. Untuk respon lebih cepat, klik tombol "Chat via WhatsApp Admin" di bawah ya.'
}

// compact = tombol bulat ikon saja (halaman aplikasi); default = tombol lengkap (landing).
export default function ChatWidget({ plan = null, billing = 'monthly', compact = false }) {
  const { app } = usePage().props
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [msgs, setMsgs] = useState([
    { from: 'admin', text: `Halo! 👋 Saya Admin ${app.brand}. Ada yang bisa dibantu soal hosting atau server?` },
  ])
  const listRef = useRef(null)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // biar animasi tutup sempat berjalan sebelum di-unmount
  useEffect(() => {
    if (open) setMounted(true)
    else {
      const t = setTimeout(() => setMounted(false), 250)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing])

  const send = (text) => {
    const clean = text.trim()
    if (!clean) return
    setMsgs((m) => [...m, { from: 'user', text: clean }])
    setInput('')
    setTyping(true)
    timers.current.push(
      setTimeout(() => {
        setTyping(false)
        setMsgs((m) => [...m, { from: 'admin', text: replyFor(clean, plan) }])
      }, 900 + Math.random() * 700),
    )
  }

  const waText = plan
    ? `Halo Admin ${app.brand}, saya tertarik dengan paket *${plan.name}* (${billing === 'yearly' ? 'Tahunan' : 'Bulanan'} - ${formatRupiah(
        billing === 'yearly' ? plan.yearly : plan.monthly,
      )}). Boleh minta info lebih lanjut?`
    : `Halo Admin ${app.brand}, saya ingin bertanya tentang paket hosting.`
  const waLink = `https://wa.me/${app.whatsapp}?text=${encodeURIComponent(waText)}`

  // Portal ke <body> supaya posisi fixed tidak terpengaruh transform/animasi parent.
  // z-40: di atas konten & topbar, tetap di bawah Modal (z-50).
  return createPortal(
    <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {mounted && (
        <div
          className={`mb-4 flex h-[min(560px,calc(100dvh-7rem))] w-[calc(100vw-2.5rem)] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:w-96 ${open ? 'pointer-events-auto animate-pop-in' : 'animate-pop-out'}`}
        >
          <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-blue-500 px-5 py-4 text-white">
            <div className="relative">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><Headphones className="h-5 w-5" /></span>
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-indigo-600" />
            </div>
            <div className="flex-1">
              <p className="font-bold">Admin {app.brand}</p>
              <p className="text-xs text-indigo-100">Online · biasanya membalas dalam 1 menit</p>
            </div>
            <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15" aria-label="Tutup chat">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
            {msgs.map((m, i) => (
              <div key={i} className={`flex animate-fade-up ${m.from === 'user' ? 'justify-end' : 'justify-start'}`} style={{ animationDuration: '.3s' }}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.from === 'user' ? 'rounded-br-md bg-indigo-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex">
                <div className="flex gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-white p-3">
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100">
                  {q}
                </button>
              ))}
            </div>
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="mb-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <WhatsAppIcon />
              Chat via WhatsApp Admin{plan ? ` · ${plan.name}` : ''}
            </a>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                send(input)
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tulis pesan…"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-base outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:text-sm"
              />
              <button type="submit" className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700" aria-label="Kirim">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        className={`group pointer-events-auto relative flex items-center rounded-full bg-indigo-600 text-white shadow-2xl shadow-indigo-600/40 transition hover:-translate-y-1 hover:bg-indigo-700 ${compact ? 'h-14 w-14 justify-center' : 'gap-3 py-2.5 pl-2.5 pr-5'}`}
        aria-label={open ? 'Tutup chat admin' : 'Buka chat admin'}
      >
        <span className={`grid place-items-center rounded-full ${compact ? 'absolute inset-0' : 'relative h-10 w-10 bg-white/15'}`}>
          <span className={`absolute transition duration-300 ${open ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}>
            <MessageCircle className="h-5 w-5" />
          </span>
          <span className={`absolute transition duration-300 ${open ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}>
            <X className="h-5 w-5" />
          </span>
          <span className={`absolute flex h-3.5 w-3.5 ${compact ? 'right-0 top-0' : '-right-0.5 -top-0.5'}`}>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-indigo-600" />
          </span>
        </span>
        {compact ? (
          !open && (
            <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              Chat Admin
            </span>
          )
        ) : (
          <span className="text-left leading-tight">
            <span className="block text-sm font-bold">Chat Admin</span>
            <span className="flex items-center gap-1 text-[11px] text-indigo-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Admin Online
            </span>
          </span>
        )}
      </button>
    </div>,
    document.body,
  )
}
