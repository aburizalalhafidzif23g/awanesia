import { useRef, useState } from 'react'
import { Link, router } from '@inertiajs/react'
import { Folder, FileCode2, FileText, Trash2, Plus, ChevronRight, ArrowLeft, Upload, Pencil, Save, Loader2, FilePlus2, FileArchive, PackageOpen } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import Modal from '@/Components/Modal'
import { Btn, Card, useConfirm } from '@/Components/ui'
import { http } from '@/lib/http'
import { fmtBytes } from '@/lib/format'

const join = (a, b) => [a, b].filter(Boolean).join('/')

export default function Files({ service, path, items, usage }) {
    const base = `/panel/${service.id}/files`
    const [name, setName] = useState('')
    const [editor, setEditor] = useState(null) // { path, contents, loading }
    const [renaming, setRenaming] = useState(null)
    const [error, setError] = useState(null)
    const [ask, confirmView] = useConfirm()
    const fileInput = useRef(null)
    const crumbs = path ? path.split('/') : []
    const opts = { preserveScroll: true, preserveState: true }

    const go = (p) => router.get(base, { path: p }, { preserveScroll: true })
    const addFolder = () => name.trim() && router.post(`${base}/folder`, { path, name: name.trim() }, { ...opts, onSuccess: () => setName('') })
    const addFile = () => name.trim() && router.post(`${base}/save`, { path: join(path, name.trim()), contents: '' }, { ...opts, onSuccess: () => setName('') })
    const upload = (files) => files.length && router.post(`${base}/upload`, { path, files: Array.from(files) }, { ...opts, forceFormData: true })
    const remove = (n) => ask(`Hapus "${n}"? Tindakan ini tidak bisa dibatalkan.`, () => router.post(`${base}/delete`, { path: join(path, n) }, opts))

    const zip = (n) => router.post(`${base}/compress`, { path: join(path, n) }, opts)
    const unzip = (n) => ask(`Ekstrak "${n}" ke folder ini? File dengan nama yang sama akan ditimpa.`, () => router.post(`${base}/extract`, { path: join(path, n) }, opts))

    const open = async (n) => {
        const p = join(path, n)
        setEditor({ path: p, contents: '', loading: true })
        try {
            const r = await http(`${base}/read?path=${encodeURIComponent(p)}`)
            setEditor({ path: p, contents: r.contents, loading: false })
        } catch (e) {
            setEditor(null)
            setError(e.message)
        }
    }
    const save = () => router.post(`${base}/save`, { path: editor.path, contents: editor.contents }, { ...opts, onSuccess: () => setEditor(null) })

    const icon = (i) => (i.type === 'dir' ? <Folder className="h-5 w-5 text-amber-500" /> : /\.(php|js|jsx|html|css|py|json|env)$/.test(i.name) ? <FileCode2 className="h-5 w-5 text-indigo-500" /> : <FileText className="h-5 w-5 text-slate-400" />)

    return (
        <PanelLayout
            service={service}
            title="File Manager"
            action={<span className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">Disk {usage.disk_used_mb} / {usage.disk_limit_mb} MB</span>}
        >
            {confirmView}
            <Card>
                {error && <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" onClick={() => setError(null)}>{error}</p>}
                <div className="mb-4 flex flex-wrap items-center gap-1 text-sm font-semibold">
                    <button onClick={() => go('')} className="rounded px-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600">/home/{service.username}</button>
                    {crumbs.map((c, i) => (
                        <span key={i} className="flex items-center gap-1">
                            <ChevronRight className="h-4 w-4 text-slate-300" />
                            <button onClick={() => go(crumbs.slice(0, i + 1).join('/'))} className="rounded px-1 text-indigo-600 hover:bg-indigo-50">{c}</button>
                        </span>
                    ))}
                </div>
                <div className="mb-4 flex flex-col gap-2 lg:flex-row">
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="nama-folder atau file.php" className="input h-10" />
                    <div className="flex flex-wrap gap-2">
                        <Btn variant="ghost" onClick={addFolder}><Plus className="h-4 w-4" /> Folder</Btn>
                        <Btn variant="ghost" onClick={addFile}><FilePlus2 className="h-4 w-4" /> File</Btn>
                        <Btn onClick={() => fileInput.current?.click()}><Upload className="h-4 w-4" /> Upload</Btn>
                        <input ref={fileInput} type="file" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
                    </div>
                </div>
                <div
                    className="overflow-hidden rounded-2xl border border-slate-200"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files) }}
                >
                    {crumbs.length > 0 && (
                        <button onClick={() => go(crumbs.slice(0, -1).join('/'))} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-semibold text-slate-500 hover:bg-slate-50">
                            <ArrowLeft className="h-4 w-4" /> ..
                        </button>
                    )}
                    {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">Folder kosong. Tarik file ke sini untuk upload.</p>}
                    {items.map((i) => (
                        <div key={i.name} className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-slate-50">
                            {icon(i)}
                            {renaming === i.name ? (
                                <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); router.post(`${base}/rename`, { path, from: i.name, to: e.target.to.value }, { ...opts, onSuccess: () => setRenaming(null) }) }}>
                                    <input name="to" defaultValue={i.name} autoFocus className="input h-9" />
                                    <Btn size="sm" type="submit">OK</Btn>
                                    <Btn size="sm" variant="ghost" onClick={() => setRenaming(null)}>Batal</Btn>
                                </form>
                            ) : (
                                <button
                                    onClick={() => (i.type === 'dir' ? go(join(path, i.name)) : open(i.name))}
                                    className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
                                >
                                    {i.name}
                                </button>
                            )}
                            <span className="hidden w-20 text-right text-xs text-slate-400 sm:block">{i.type === 'dir' ? '-' : fmtBytes(i.size)}</span>
                            <span className="hidden w-32 text-right text-xs text-slate-400 md:block">{new Date(i.modified * 1000).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            {i.type === 'file' && /\.zip$/i.test(i.name) ? (
                                <button onClick={() => unzip(i.name)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label={`Ekstrak ${i.name}`} title="Ekstrak"><PackageOpen className="h-4 w-4" /></button>
                            ) : (
                                <button onClick={() => zip(i.name)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label={`Jadikan zip ${i.name}`} title="Jadikan zip"><FileArchive className="h-4 w-4" /></button>
                            )}
                            <button onClick={() => setRenaming(i.name)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label={`Ganti nama ${i.name}`}><Pencil className="h-4 w-4" /></button>
                            <button onClick={() => remove(i.name)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${i.name}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                    ))}
                </div>
            </Card>

            <Modal open={!!editor} onClose={() => setEditor(null)} wide>
                {editor && (
                    <div className="p-6">
                        <p className="pr-10 font-mono text-sm font-bold text-slate-900">/{editor.path}</p>
                        {editor.loading ? (
                            <div className="grid h-80 place-items-center"><Loader2 className="h-6 w-6 animate-spin text-indigo-500" /></div>
                        ) : (
                            <textarea
                                value={editor.contents}
                                onChange={(e) => setEditor({ ...editor, contents: e.target.value })}
                                spellCheck={false}
                                className="mt-4 h-[60vh] w-full resize-none rounded-2xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100 outline-none focus:ring-4 focus:ring-indigo-100"
                            />
                        )}
                        <div className="mt-4 flex justify-end gap-2">
                            <Btn variant="ghost" onClick={() => setEditor(null)}>Tutup</Btn>
                            <Btn onClick={save} disabled={editor.loading}><Save className="h-4 w-4" /> Simpan</Btn>
                        </div>
                    </div>
                )}
            </Modal>
            <p className="text-center text-xs text-slate-400"><Link href={`/panel/${service.id}/terminal`} className="hover:text-indigo-600">Lebih suka command line? Buka Terminal →</Link></p>
        </PanelLayout>
    )
}
