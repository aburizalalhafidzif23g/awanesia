import { router } from '@inertiajs/react'
import { ArchiveRestore, Plus, RotateCcw, Trash2 } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { Btn, Card, Empty, useConfirm } from '@/Components/ui'
import { fmtDateTime } from '@/lib/format'

export default function Backups({ service, backups, max }) {
    const [ask, confirmView] = useConfirm()
    const url = `/panel/${service.id}/backups`
    const opts = { preserveScroll: true }
    return (
        <PanelLayout service={service} title="Backup" action={<Btn onClick={() => router.post(url, {}, opts)} disabled={backups.length >= max}><Plus className="h-4 w-4" /> Buat Backup</Btn>}>
            {confirmView}
            <Card title={`Backup tersimpan (${backups.length}/${max})`} subtitle="Backup berisi seluruh file home, konfigurasi domain, database, dan FTP.">
                {backups.length === 0 ? (
                    <Empty icon={ArchiveRestore} title="Belum ada backup">Buat backup sebelum mengubah file penting.</Empty>
                ) : (
                    <div className="space-y-2">
                        {backups.map((b) => (
                            <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                                <ArchiveRestore className="h-5 w-5 text-indigo-500" />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-slate-900">{b.label}</p>
                                    <p className="text-xs text-slate-500">{fmtDateTime(b.created_at)} · {b.size_mb} MB</p>
                                </div>
                                <Btn variant="ghost" size="sm" onClick={() => ask('Pulihkan backup ini? File saat ini akan diganti isi backup.', () => router.post(`${url}/${b.id}/restore`, {}, opts))}><RotateCcw className="h-3.5 w-3.5" /> Pulihkan</Btn>
                                <button onClick={() => ask('Hapus backup ini?', () => router.delete(`${url}/${b.id}`, opts))} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </PanelLayout>
    )
}
