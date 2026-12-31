import { useEffect, useRef, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { http } from '@/lib/http'
import { Card } from '@/Components/ui'
import CopyField from '@/Components/CopyField'

export default function Terminal({ service, external }) {
    return external ? <WebTerminal service={service} external={external} /> : <SimulatedTerminal service={service} />
}

function WebTerminal({ service, external }) {
    return (
        <PanelLayout service={service} title="Web Terminal">
            <Card title="Masuk ke terminal server" subtitle="Terminal terbuka di tab baru. Login dengan akun hosting di bawah ini.">
                <div className="grid gap-4 md:grid-cols-2">
                    <CopyField label="Username Hosting" value={external.username} />
                    <CopyField label="Password" value={external.password || '-'} secret />
                </div>
                <a href={external.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700">
                    <ExternalLink className="h-4 w-4" /> Buka Web Terminal
                </a>
                <p className="mt-4 text-xs text-slate-500">Password tidak terlihat saat diketik atau ditempel. Itu normal.</p>
            </Card>
        </PanelLayout>
    )
}

function SimulatedTerminal({ service }) {
    const [lines, setLines] = useState([{ type: 'out', text: `Terhubung ke ${service.domain} sebagai ${service.username}. Ketik 'help' untuk daftar perintah.` }])
    const [cwd, setCwd] = useState('')
    const [input, setInput] = useState('')
    const [busy, setBusy] = useState(false)
    const [history, setHistory] = useState([])
    const [hIdx, setHIdx] = useState(-1)
    const endRef = useRef(null)
    const inputRef = useRef(null)
    const prompt = `${service.username}@${service.domain.split('.')[0]}:~${cwd ? '/' + cwd : ''}$`

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'end' })
    }, [lines])

    const run = async (e) => {
        e.preventDefault()
        const cmd = input.trim()
        setInput('')
        setHIdx(-1)
        if (!cmd) return
        setHistory((h) => [cmd, ...h].slice(0, 50))
        if (cmd === 'clear') return setLines([])
        setLines((l) => [...l, { type: 'cmd', text: `${prompt} ${cmd}` }])
        setBusy(true)
        try {
            const r = await http(`/panel/${service.id}/terminal`, { method: 'POST', body: { command: cmd, cwd } })
            setCwd(r.cwd)
            if (r.output) setLines((l) => [...l, { type: 'out', text: r.output }])
        } catch (err) {
            setLines((l) => [...l, { type: 'err', text: err.message }])
        } finally {
            setBusy(false)
            inputRef.current?.focus()
        }
    }

    const onKey = (e) => {
        if (e.key === 'ArrowUp' && history.length) {
            e.preventDefault()
            const i = Math.min(history.length - 1, hIdx + 1)
            setHIdx(i)
            setInput(history[i])
        } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            const i = hIdx - 1
            setHIdx(i)
            setInput(i >= 0 ? history[i] : '')
        }
    }

    return (
        <PanelLayout service={service} title="Web Terminal">
            <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-xl" onClick={() => inputRef.current?.focus()}>
                <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
                    <span className="h-3 w-3 rounded-full bg-rose-500" /><span className="h-3 w-3 rounded-full bg-amber-400" /><span className="h-3 w-3 rounded-full bg-emerald-500" />
                    <span className="ml-3 font-mono text-xs text-slate-400">{service.username}@{service.domain}</span>
                </div>
                <div className="h-[60vh] overflow-y-auto p-4 font-mono text-[13px] leading-relaxed">
                    {lines.map((l, i) => (
                        <pre key={i} className={`whitespace-pre-wrap break-words ${l.type === 'cmd' ? 'text-emerald-400' : l.type === 'err' ? 'text-rose-400' : 'text-slate-300'}`}>{l.text}</pre>
                    ))}
                    <form onSubmit={run} className="flex items-center gap-2">
                        <span className="shrink-0 text-emerald-400">{prompt}</span>
                        <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey} disabled={busy} autoFocus spellCheck={false} autoComplete="off" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-slate-100 outline-none focus:ring-0" aria-label="Perintah terminal" />
                    </form>
                    <div ref={endRef} />
                </div>
            </div>
            <p className="text-xs text-slate-500">Mode simulasi: perintah dijalankan di sandbox. Saat server sungguhan terhubung, terminal ini diteruskan ke shell akun (SSH/chroot).</p>
        </PanelLayout>
    )
}
