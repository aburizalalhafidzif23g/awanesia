import { router, useForm } from '@inertiajs/react'
import { Network, Plus, Trash2, Lock } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { Btn, Card, Empty, Field, useConfirm } from '@/Components/ui'
import CopyField from '@/Components/CopyField'

export default function Ftp({ service, accounts, host, suffix }) {
    const { data, setData, post, processing, errors, reset } = useForm({ user: '', password: '', directory: 'public_html' })
    const [ask, confirmView] = useConfirm()
    const max = service.limits.ftp_accounts
    return (
        <PanelLayout service={service} title="Akun FTP">
            {confirmView}
            {max === 0 ? (
                <Card>
                    <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-5 text-sm text-amber-800">
                        <Lock className="mt-0.5 h-5 w-5 shrink-0" />
                        <div>Paket {service.plan} belum termasuk akun FTP tambahan. Gunakan File Manager untuk upload, atau upgrade ke Bisnis UMKM untuk 3 akun FTP chroot.</div>
                    </div>
                </Card>
            ) : (
                <Card title="Buat akun FTP" subtitle={`Akun di-chroot ke folder yang dipilih (${max === -1 ? 'tanpa batas' : `maks. ${max} akun`}).`}>
                    <form onSubmit={(e) => { e.preventDefault(); post(`/panel/${service.id}/ftp`, { preserveScroll: true, onSuccess: () => reset() }) }} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
                        <Field label="Username" error={errors.user}>
                            <div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
                                <input value={data.user} onChange={(e) => setData('user', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} className="h-11 min-w-0 flex-1 rounded-l-xl border-0 bg-transparent px-3.5 text-base outline-none focus:ring-0 sm:text-sm" placeholder="dev" />
                                <span className="truncate pr-3 text-xs text-slate-400">{suffix}</span>
                            </div>
                        </Field>
                        <Field label="Password (opsional)" error={errors.password}><input value={data.password} onChange={(e) => setData('password', e.target.value)} className="input" placeholder="otomatis" /></Field>
                        <Field label="Folder" error={errors.directory}><input value={data.directory} onChange={(e) => setData('directory', e.target.value)} className="input" /></Field>
                        <Btn type="submit" disabled={processing || !data.user} className="h-11"><Plus className="h-4 w-4" /> Buat</Btn>
                    </form>
                </Card>
            )}
            <Card title="Koneksi FTP">
                <div className="grid gap-4 md:grid-cols-3">
                    {host ? <CopyField label="Host" value={host} /> : <p className="self-center text-sm text-slate-500">Hubungi admin untuk alamat server FTP.</p>}
                    <CopyField label="Port" value="21" />
                    <CopyField label="Protokol" value="FTPS (explicit TLS)" />
                </div>
            </Card>
            <Card title={`Akun (${accounts.length})`}>
                {accounts.length === 0 ? (
                    <Empty icon={Network} title="Belum ada akun FTP" />
                ) : (
                    <div className="space-y-2">
                        {accounts.map((a) => (
                            <div key={a.user} className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                                <Network className="h-5 w-5 text-indigo-500" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-mono text-sm font-semibold text-slate-900">{a.user}</p>
                                    <p className="text-xs text-slate-500">chroot: /{a.directory}</p>
                                </div>
                                <button onClick={() => ask(`Hapus akun FTP ${a.user}?`, () => router.delete(`/panel/${service.id}/ftp/${encodeURIComponent(a.user)}`, { preserveScroll: true }))} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </PanelLayout>
    )
}
