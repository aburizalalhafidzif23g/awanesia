import { router, useForm } from '@inertiajs/react'
import { Globe, Plus, ShieldCheck, ShieldAlert, Trash2 } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { Btn, Card, Field, useConfirm } from '@/Components/ui'
import { fmtDate } from '@/lib/format'

const TYPE = { primary: 'Utama', addon: 'Addon domain', subdomain: 'Subdomain' }

export default function Domains({ service, domains }) {
    const { data, setData, post, processing, errors, reset } = useForm({ domain: '', type: 'subdomain' })
    const [ask, confirmView] = useConfirm()
    const url = `/panel/${service.id}/domains`
    const max = service.limits.domains
    const opts = { preserveScroll: true }

    return (
        <PanelLayout service={service} title="Domain & SSL">
            {confirmView}
            <Card title="Tambah domain" subtitle={`Addon domain: ${max === -1 ? 'tanpa batas' : `maks. ${max}`} (termasuk domain utama). Subdomain tidak dihitung.`}>
                <form onSubmit={(e) => { e.preventDefault(); post(url, { ...opts, onSuccess: () => reset('domain') }) }} className="grid gap-3 md:grid-cols-[auto_1fr_auto] md:items-end">
                    <Field label="Jenis">
                        <select value={data.type} onChange={(e) => setData('type', e.target.value)} className="input">
                            <option value="subdomain">Subdomain</option>
                            <option value="addon">Addon domain</option>
                        </select>
                    </Field>
                    <Field label="Domain" error={errors.domain}>
                        <input value={data.domain} onChange={(e) => setData('domain', e.target.value.toLowerCase().trim())} className="input" placeholder={data.type === 'subdomain' ? `api.${service.domain}` : 'tokoku.com'} />
                    </Field>
                    <Btn type="submit" disabled={processing || !data.domain} className="h-11"><Plus className="h-4 w-4" /> Tambah</Btn>
                </form>
                <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
                    Subdomain harus di bawah domain Anda. Untuk memakai domain sendiri (addon), hubungi admin setelah menambahkannya supaya domain itu disambungkan ke server.
                </p>
            </Card>
            <Card title="Daftar domain">
                <div className="space-y-3">
                    {domains.map((d) => (
                        <div key={d.domain} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                            <Globe className="hidden h-5 w-5 text-indigo-500 sm:block" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-slate-900">{d.domain} <span className="ml-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-500">{TYPE[d.type]}</span></p>
                                <p className="text-xs text-slate-500">Root: /{d.document_root}{d.ssl && d.ssl_expires_at && ` · SSL s/d ${fmtDate(d.ssl_expires_at)}`}</p>
                            </div>
                            {d.ssl ? (
                                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:self-auto"><ShieldCheck className="h-4 w-4" /> SSL Aktif</span>
                            ) : (
                                <Btn variant="ghost" onClick={() => router.post(`${url}/ssl`, { domain: d.domain }, opts)} className="self-start sm:self-auto">
                                    <ShieldAlert className="h-4 w-4 text-amber-500" /> Pasang SSL
                                </Btn>
                            )}
                            {d.type !== 'primary' && (
                                <button onClick={() => ask(`Hapus domain ${d.domain}?`, () => router.post(`${url}/remove`, { domain: d.domain }, opts))} className="grid h-10 w-10 place-items-center self-start rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:self-auto" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
                            )}
                        </div>
                    ))}
                </div>
            </Card>
        </PanelLayout>
    )
}
