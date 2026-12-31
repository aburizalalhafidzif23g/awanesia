import { router, useForm } from '@inertiajs/react'
import { Database, Plus, Trash2 } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { Btn, Card, Empty, Field, useConfirm } from '@/Components/ui'
import CopyField from '@/Components/CopyField'
import { fmtDateTime } from '@/lib/format'

const limitText = (n) => (n === -1 || n == null ? 'tanpa batas' : `maks. ${n}`)

export default function Databases({ service, databases, prefix, phpmyadmin }) {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', password: '' })
    const [ask, confirmView] = useConfirm()
    const max = service.limits.databases
    return (
        <PanelLayout service={service} title="Database MariaDB">
            {confirmView}
            <Card title="Buat database baru" subtitle={`Database & user dibuat sekaligus (${limitText(max)} untuk paket ${service.plan}).`}>
                <form onSubmit={(e) => { e.preventDefault(); post(`/panel/${service.id}/databases`, { preserveScroll: true, onSuccess: () => reset() }) }} className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                    <Field label="Nama database" error={errors.name}>
                        <div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
                            <span className="pl-3.5 font-mono text-sm text-slate-400">{prefix}</span>
                            <input value={data.name} onChange={(e) => setData('name', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} className="h-11 min-w-0 flex-1 rounded-r-xl border-0 bg-transparent px-1 text-base outline-none focus:ring-0 sm:text-sm" placeholder="toko" />
                        </div>
                    </Field>
                    <Field label="Password user (opsional)" error={errors.password}>
                        <input type="text" value={data.password} onChange={(e) => setData('password', e.target.value)} className="input" placeholder="kosongkan = dibuat otomatis" />
                    </Field>
                    <Btn type="submit" disabled={processing || !data.name} className="h-11"><Plus className="h-4 w-4" /> Buat</Btn>
                </form>
            </Card>
            <Card title={`Database kamu (${databases.length})`}>
                {databases.length === 0 ? (
                    <Empty icon={Database} title="Belum ada database" />
                ) : (
                    <div className="space-y-3">
                        {databases.map((d) => (
                            <div key={d.name} className="grid gap-3 rounded-2xl border border-slate-200 p-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
                                <CopyField label="Database" value={d.name} />
                                <CopyField label="User" value={d.user} />
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-slate-400">{fmtDateTime(d.created_at)}</span>
                                    <button onClick={() => ask(`Hapus database ${d.name} beserta isinya?`, () => router.delete(`/panel/${service.id}/databases/${d.name}`, { preserveScroll: true }))} className="grid h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <p className="mt-4 text-xs text-slate-500">Host database: <span className="font-mono">127.0.0.1</span> · Port 3306. Password user ditampilkan sekali saat dibuat.</p>
                {phpmyadmin && <a href={phpmyadmin} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-indigo-600 hover:underline">Buka phpMyAdmin →</a>}
            </Card>
        </PanelLayout>
    )
}
