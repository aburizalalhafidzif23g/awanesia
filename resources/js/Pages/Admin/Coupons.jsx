import { useState } from 'react'
import { router, useForm } from '@inertiajs/react'
import { Plus, Pencil, Trash2, TicketPercent } from 'lucide-react'
import AdminLayout from '@/Layouts/AdminLayout'
import Modal from '@/Components/Modal'
import { Btn, Card, Empty, Field, useConfirm } from '@/Components/ui'
import { fmtDateTime, formatRupiah } from '@/lib/format'

const EMPTY = {
    code: '', description: '', type: 'percent', value: 10, max_discount: '', min_amount: 0, starts_at: '', ends_at: '',
    max_uses: '', max_uses_per_user: 1, plan_ids: [], billing_cycle: '', new_users_only: false, is_active: true,
}

function CouponForm({ coupon, plans, onDone }) {
    const init = coupon
        ? { ...EMPTY, ...coupon, starts_at: coupon.starts_at_input || '', ends_at: coupon.ends_at_input || '', plan_ids: coupon.plan_ids || [], billing_cycle: coupon.billing_cycle || '', max_discount: coupon.max_discount ?? '', max_uses: coupon.max_uses ?? '', description: coupon.description || '' }
        : EMPTY
    const { data, setData, post, put, processing, errors, transform } = useForm(init)
    transform((d) => ({
        ...d,
        max_discount: d.max_discount === '' ? null : d.max_discount,
        max_uses: d.max_uses === '' ? null : d.max_uses,
        starts_at: d.starts_at || null,
        ends_at: d.ends_at || null,
        billing_cycle: d.billing_cycle || null,
    }))
    const submit = (e) => {
        e.preventDefault()
        const o = { preserveScroll: true, onSuccess: onDone }
        if (coupon) put(`/admin/coupons/${coupon.id}`, o)
        else post('/admin/coupons', o)
    }
    const togglePlan = (id) => setData('plan_ids', data.plan_ids.includes(id) ? data.plan_ids.filter((x) => x !== id) : [...data.plan_ids, id])
    return (
        <form onSubmit={submit} className="space-y-4 p-6">
            <p className="pr-10 text-lg font-bold text-slate-900">{coupon ? `Edit ${coupon.code}` : 'Kupon baru'}</p>
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Kode" error={errors.code}><input className="input uppercase" value={data.code} onChange={(e) => setData('code', e.target.value.toUpperCase())} required /></Field>
                <Field label="Tipe"><select className="input" value={data.type} onChange={(e) => setData('type', e.target.value)}><option value="percent">Persen (%)</option><option value="fixed">Nominal (Rp)</option></select></Field>
                <Field label={data.type === 'percent' ? 'Nilai (%)' : 'Nilai (Rp)'} error={errors.value}><input type="number" className="input" value={data.value} onChange={(e) => setData('value', e.target.value)} required /></Field>
            </div>
            <Field label="Deskripsi"><input className="input" value={data.description} onChange={(e) => setData('description', e.target.value)} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
                {data.type === 'percent' && <Field label="Maks. potongan (Rp)" error={errors.max_discount}><input type="number" className="input" value={data.max_discount} onChange={(e) => setData('max_discount', e.target.value)} placeholder="tanpa batas" /></Field>}
                <Field label="Min. transaksi (Rp)" error={errors.min_amount}><input type="number" className="input" value={data.min_amount} onChange={(e) => setData('min_amount', e.target.value)} /></Field>
                <Field label="Siklus"><select className="input" value={data.billing_cycle} onChange={(e) => setData('billing_cycle', e.target.value)}><option value="">Semua</option><option value="monthly">Bulanan saja</option><option value="yearly">Tahunan saja</option></select></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Mulai berlaku" error={errors.starts_at}><input type="datetime-local" className="input" value={data.starts_at} onChange={(e) => setData('starts_at', e.target.value)} /></Field>
                <Field label="Berakhir" error={errors.ends_at}><input type="datetime-local" className="input" value={data.ends_at} onChange={(e) => setData('ends_at', e.target.value)} /></Field>
                <Field label="Kuota total pemakaian" error={errors.max_uses}><input type="number" className="input" value={data.max_uses} onChange={(e) => setData('max_uses', e.target.value)} placeholder="tanpa batas" /></Field>
                <Field label="Maks. per pengguna (0 = bebas)" error={errors.max_uses_per_user}><input type="number" className="input" value={data.max_uses_per_user} onChange={(e) => setData('max_uses_per_user', e.target.value)} /></Field>
            </div>
            <div>
                <span className="label">Berlaku untuk paket (kosong = semua)</span>
                <div className="flex flex-wrap gap-2">
                    {plans.map((p) => (
                        <button type="button" key={p.id} onClick={() => togglePlan(p.id)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${data.plan_ids.includes(p.id) ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-200'}`}>{p.name}</button>
                    ))}
                </div>
            </div>
            <div className="flex flex-wrap gap-5 text-sm font-semibold text-slate-700">
                <label className="flex items-center gap-2"><input type="checkbox" checked={data.new_users_only} onChange={(e) => setData('new_users_only', e.target.checked)} /> Khusus pengguna baru</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} /> Aktif</label>
            </div>
            <div className="flex justify-end gap-2"><Btn variant="ghost" onClick={onDone}>Batal</Btn><Btn type="submit" disabled={processing}>Simpan</Btn></div>
        </form>
    )
}

export default function Coupons({ coupons, plans }) {
    const [editing, setEditing] = useState(null)
    const [ask, confirmView] = useConfirm()
    const planName = (ids) => (ids?.length ? ids.map((id) => plans.find((p) => p.id === id)?.name).filter(Boolean).join(', ') : 'Semua paket')
    return (
        <AdminLayout title="Kupon & Diskon" subtitle="Promo persen/nominal, periode berlaku, kuota, paket tertentu, dan promo pengguna baru." action={<Btn onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Kupon Baru</Btn>}>
            {confirmView}
            <Card>
                {coupons.length === 0 ? (
                    <Empty icon={TicketPercent} title="Belum ada kupon" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="table-base">
                            <thead><tr><th>Kode</th><th>Potongan</th><th>Syarat</th><th>Periode</th><th>Terpakai</th><th /></tr></thead>
                            <tbody>
                                {coupons.map((c) => (
                                    <tr key={c.id} className={c.is_active ? '' : 'opacity-50'}>
                                        <td><p className="font-mono font-bold text-slate-900">{c.code}</p><p className="text-xs text-slate-500">{c.description}</p></td>
                                        <td className="font-semibold text-emerald-700">{c.type === 'percent' ? `${c.value}%` : formatRupiah(c.value)}{c.max_discount ? <span className="block text-xs font-normal text-slate-500">maks. {formatRupiah(c.max_discount)}</span> : null}</td>
                                        <td className="text-xs text-slate-600">
                                            {planName(c.plan_ids)}
                                            {c.billing_cycle && <><br />{c.billing_cycle === 'yearly' ? 'Tahunan' : 'Bulanan'} saja</>}
                                            {c.new_users_only && <><br />Pengguna baru</>}
                                            {c.min_amount > 0 && <><br />Min. {formatRupiah(c.min_amount)}</>}
                                        </td>
                                        <td className="text-xs text-slate-600">{c.starts_at ? fmtDateTime(c.starts_at) : 'Sekarang'}<br />s/d {c.ends_at ? fmtDateTime(c.ends_at) : 'tanpa batas'}</td>
                                        <td className="font-semibold">{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                                        <td className="whitespace-nowrap text-right">
                                            <button onClick={() => setEditing(c)} className="inline-grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                                            <button onClick={() => ask(`Hapus kupon ${c.code}?`, () => router.delete(`/admin/coupons/${c.id}`, { preserveScroll: true }))} className="inline-grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
            <Modal open={!!editing} onClose={() => setEditing(null)} wide>
                {editing && <CouponForm key={editing === 'new' ? 'new' : editing.id} coupon={editing === 'new' ? null : editing} plans={plans} onDone={() => setEditing(null)} />}
            </Modal>
        </AdminLayout>
    )
}
