import { Link } from '@inertiajs/react'
import { Server, Activity, Cpu, MemoryStick, HardDrive, FolderOpen, Globe, Database, ArchiveRestore, ChevronRight, Network } from 'lucide-react'
import PanelLayout from '@/Layouts/PanelLayout'
import { Card } from '@/Components/ui'
import CopyField from '@/Components/CopyField'
import { fmtDate } from '@/lib/format'

const SERVICE_NAMES = { lshttpd: 'Web server', mariadb: 'Database', 'pure-ftpd': 'FTP', 'sanpanel-terminal': 'Web Terminal' }

export default function Overview({ service, usage, counts, credentials }) {
    const diskPct = Math.max(1, Math.round((usage.disk_used_mb / usage.disk_limit_mb) * 100))
    const live = [
        ['CPU', usage.cpu_percent, 'bg-indigo-500', Cpu, `${usage.cpu_percent}%`],
        ['RAM', usage.ram_percent, 'bg-blue-500', MemoryStick, `${usage.ram_percent}%`],
        ['Disk', diskPct, 'bg-emerald-500', HardDrive, `${usage.disk_used_mb} / ${usage.disk_limit_mb} MB`],
    ]
    const base = `/panel/${service.id}`
    const tiles = [
        ['File Manager', null, FolderOpen, `${base}/files`],
        ['Domain', counts.domains, Globe, `${base}/domains`],
        ['Database', counts.databases, Database, `${base}/databases`],
        ['Akun FTP', counts.ftp, Network, `${base}/ftp`],
        ['Backup', counts.backups, ArchiveRestore, `${base}/backups`],
    ]
    return (
        <PanelLayout service={service} title="Ringkasan">
            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Server className="h-6 w-6" /></span>
                        <div>
                            <p className="text-lg font-bold text-slate-900">{service.domain}</p>
                            <p className="text-sm text-slate-500">{service.plan}{usage.ip && ` · IP ${usage.ip}`} · aktif s/d {fmtDate(service.expires_at)}</p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200"><Activity className="h-3.5 w-3.5" /> Online</span>
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-3">
                    {live.map(([l, v, c, Icon, text]) => (
                        <div key={l} className="rounded-2xl bg-slate-50 p-4">
                            <div className="flex items-center justify-between text-sm font-semibold text-slate-600">
                                <span className="flex items-center gap-2"><Icon className="h-4 w-4" /> {l}</span>
                                <span className="tabular-nums text-slate-900">{text}</span>
                            </div>
                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                                <div className={`h-full rounded-full transition-[width] duration-700 ${c}`} style={{ width: `${v}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
                {usage.processes !== null && <p className="mt-4 text-sm text-slate-500">Proses berjalan di akun ini: <span className="font-semibold text-slate-900">{usage.processes}</span></p>}
            </Card>
            {Object.keys(usage.services).length > 0 && (
                <Card title="Status layanan server">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {Object.entries(usage.services).map(([name, active]) => (
                            <div key={name} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                                <span className="font-semibold text-slate-700">{SERVICE_NAMES[name] ?? name}</span>
                                <span className={`flex items-center gap-1.5 text-xs font-bold ${active ? 'text-emerald-700' : 'text-rose-600'}`}>
                                    <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} /> {active ? 'Aktif' : 'Mati'}
                                </span>
                            </div>
                        ))}
                    </div>
                </Card>
            )}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                {tiles.map(([l, n, Icon, href]) => (
                    <Link key={l} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                        <Icon className="h-6 w-6 text-indigo-500" />
                        <p className="mt-4 text-2xl font-extrabold text-slate-900">{n ?? '›'}</p>
                        <p className="flex items-center gap-1 text-sm font-medium text-slate-500">{l} <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></p>
                    </Link>
                ))}
            </div>
            <Card title="Akun hosting (untuk Web Terminal)">
                <div className="grid gap-4 md:grid-cols-3">
                    <CopyField label="Host" value={credentials.host} />
                    <CopyField label="Username" value={credentials.username} />
                    <CopyField label="Password" value={credentials.password || '-'} secret />
                </div>
            </Card>
        </PanelLayout>
    )
}
