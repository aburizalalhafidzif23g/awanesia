import { useState } from 'react'
import { router, useForm } from '@inertiajs/react'
import { Plus, Pencil, Trash2, Sparkles } from 'lucide-react'
import AdminLayout from '@/Layouts/AdminLayout'
import Modal from '@/Components/Modal'
import SpecIcon from '@/Components/SpecIcon'
import { Btn, Card, Field, useConfirm } from '@/Components/ui'
import { SPEC_ICON_NAMES } from '@/lib/content'
import { formatRupiah } from '@/lib/format'

const LIMITS = [
    ['disk_mb', 'Disk (MB)'],
    ['domains', 'Domain'],
    ['databases', 'Database'],
    ['ftp_accounts', 'Akun FTP'],
    ['terminal', 'Terminal (1/0)'],
    ['root', 'Root (1/0)'],
    ['cpu_cores', 'CPU core'],
    ['ram_mb', 'RAM (MB)'],
]
const EMPTY = {
    slug: '', name: '', tagline: '', type: 'shared', price_monthly: 0, price_monthly_student: 0, badge: '', sort: 0,
    is_popular: false, is_active: true, limits: { disk_mb: 1024, domains: 1, databases: 1, ftp_accounts: 0, terminal: 1 }, specs: [], features: [],
}

function PlanForm({ plan, onDone }) {
    const { data, setData, post, put, processing, errors, transform } = useForm(plan ? { ...EMPTY, ...plan, badge: plan.badge || '', tagline: plan.tagline || '' } : EMPTY)
    const [featuresText, setFeaturesText] = useState((data.features || []).join('\n'))
    transform((d) => ({ ...d, features: featuresText.split('\n').map((x) => x.trim()).filter(Boolean), limits: Object.fromEntries(Object.entries(d.limits).filter(([, v]) => v !== '' && v !== null)) }))
    const submit = (e) => {
        e.preventDefault()
        const o = { preserveScroll: true, onSuccess: onDone }
        if (plan) put(`/admin/plans/${plan.id}`, o)
        else post('/admin/plans', o)
    }
    const num = (v) => (v === '' ? '' : Number(v))
    const errList = Object.values(errors)
    return (
        <form onSubmit={submit} className="space-y-4 p-6">
            <p className="pr-10 text-lg font-bold text-slate-900">{plan ? `Edit ${plan.name}` : 'Paket baru'}</p>
            {errList.length > 0 && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{errList[0]}</div>}
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Nama"><input className="input" value={data.name} onChange={(e) => setData('name', e.target.value)} required /></Field>
                <Field label="Slug"><input className="input" value={data.slug} onChange={(e) => setData('slug', e.target.value.toLowerCase())} required /></Field>
                <Field label="Tipe"><select className="input" value={data.type} onChange={(e) => setData('type', e.target.value)}><option value="shared">Shared hosting</option><option value="vps">VPS</option></select></Field>
            </div>
            <Field label="Tagline"><input className="input" value={data.tagline} onChange={(e) => setData('tagline', e.target.value)} /></Field>
            <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Harga umum /bln"><input type="number" className="input" value={data.price_monthly} onChange={(e) => setData('price_monthly', num(e.target.value))} /></Field>
                <Field label="Harga mahasiswa /bln"><input type="number" className="input" value={data.price_monthly_student} onChange={(e) => setData('price_monthly_student', num(e.target.value))} /></Field>
                <Field label="Badge"><input className="input" value={data.badge} onChange={(e) => setData('badge', e.target.value)} placeholder="Tahap 2.0" /></Field>
                <Field label="Urutan"><input type="number" className="input" value={data.sort} onChange={(e) => setData('sort', num(e.target.value))} /></Field>
            </div>
            <div>
                <span className="label">Batas sumber daya (-1 = unlimited, kosong = tidak dipakai)</span>
                <div className="grid gap-2 sm:grid-cols-4">
                    {LIMITS.map(([k, l]) => (
                        <label key={k} className="text-xs font-semibold text-slate-500">{l}
                            <input type="number" className="input mt-1 h-9" value={data.limits[k] ?? ''} onChange={(e) => setData('limits', { ...data.limits, [k]: num(e.target.value) })} />
                        </label>
                    ))}
                </div>
            </div>
            <div>
                <span className="label">Spesifikasi kartu (maks. 4)</span>
                <div className="space-y-2">
                    {data.specs.map((s, i) => (
                        <div key={i} className="flex gap-2">
                            <select className="input h-9 w-36" value={s.icon} onChange={(e) => setData('specs', data.specs.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))}>
                                {SPEC_ICON_NAMES.map((n) => <option key={n}>{n}</option>)}
                            </select>
                            <input className="input h-9" value={s.label} onChange={(e) => setData('specs', data.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                            <Btn size="sm" variant="danger" onClick={() => setData('specs', data.specs.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Btn>
                        </div>
                    ))}
                    {data.specs.length < 4 && <Btn size="sm" variant="ghost" onClick={() => setData('specs', [...data.specs, { icon: 'disk', label: '' }])}><Plus className="h-3.5 w-3.5" /> Spesifikasi</Btn>}
                </div>
            </div>
            <Field label="Fitur (satu per baris)"><textarea className="input h-28 py-2" value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} /></Field>
            <div className="flex flex-wrap gap-5 text-sm font-semibold text-slate-700">
                <label className="flex items-center gap-2"><input type="checkbox" checked={data.is_popular} onChange={(e) => setData('is_popular', e.target.checked)} /> Paling laris</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} /> Aktif (tampil di landing)</label>
            </div>
            <div className="flex justify-end gap-2"><Btn variant="ghost" onClick={onDone}>Batal</Btn><Btn type="submit" disabled={processing}>Simpan</Btn></div>
        </form>
    )
}

export default function Plans({ plans }) {
    const [editing, setEditing] = useState(null) // null | 'new' | plan
    const [ask, confirmView] = useConfirm()
    return (
        <AdminLayout title="Paket" subtitle="Harga, batas sumber daya, dan tampilan kartu harga." action={<Btn onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Paket Baru</Btn>}>
            {confirmView}
            <div className="grid gap-4 lg:grid-cols-3">
                {plans.map((p) => (
                    <Card key={p.id} className={p.is_active ? '' : 'opacity-60'}>
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="flex items-center gap-2 text-lg font-bold text-slate-900">{p.name} {p.is_popular && <Sparkles className="h-4 w-4 text-indigo-500" />}</p>
                                <p className="text-xs text-slate-500">{p.slug} · {p.type} · {p.services_count} layanan {!p.is_active && '· nonaktif'}</p>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => setEditing(p)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                                <button onClick={() => ask(`Hapus paket ${p.name}? Jika masih dipakai, paket hanya dinonaktifkan.`, () => router.delete(`/admin/plans/${p.id}`, { preserveScroll: true }))} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <p className="mt-4 text-2xl font-extrabold text-slate-900">{formatRupiah(p.price_monthly)}<span className="text-sm font-medium text-slate-500">/bln</span></p>
                        <p className="text-sm font-semibold text-emerald-600">Mahasiswa {formatRupiah(p.price_monthly_student)}/bln</p>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            {p.specs.map((s) => (
                                <span key={s.label} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"><SpecIcon name={s.icon} className="h-4 w-4 text-indigo-500" /> {s.label}</span>
                            ))}
                        </div>
                    </Card>
                ))}
            </div>
            <Modal open={!!editing} onClose={() => setEditing(null)} wide>
                {editing && <PlanForm key={editing === 'new' ? 'new' : editing.id} plan={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
            </Modal>
        </AdminLayout>
    )
}
