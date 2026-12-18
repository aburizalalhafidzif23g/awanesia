import { useState } from 'react'
import { Copy, Check, Eye, EyeOff } from 'lucide-react'
import { copyText } from '@/lib/hooks'

export default function CopyField({ label, value, secret }) {
  const [copied, setCopied] = useState(false)
  const [show, setShow] = useState(!secret)
  const doCopy = async () => {
    if (await copyText(value)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-500">{label}</p>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-3.5 pr-1.5">
        <code className="flex-1 truncate font-mono text-sm text-slate-800">{show ? value : '•'.repeat(Math.min(value.length, 14))}</code>
        {secret && (
          <button onClick={() => setShow((s) => !s)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800" aria-label={show ? 'Sembunyikan' : 'Tampilkan'}>
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
        <button
          onClick={doCopy}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
            copied ? 'bg-emerald-500 text-white' : 'bg-white text-slate-700 shadow-sm hover:text-indigo-700'
          }`}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Tersalin' : 'Copy'}
        </button>
      </div>
    </div>
  )
}
