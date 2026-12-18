import { Head } from '@inertiajs/react'
import { Gauge, FolderOpen, Database, Globe, ArchiveRestore, TerminalSquare, Network } from 'lucide-react'
import AppShell from '@/Components/AppShell'

export default function PanelLayout({ service, title, children, action }) {
    const base = `/panel/${service.id}`
    const menu = [
        { href: base, label: 'Ringkasan', icon: Gauge, exact: true },
        { href: `${base}/files`, label: 'File Manager', icon: FolderOpen },
        { href: `${base}/databases`, label: 'Database', icon: Database },
        { href: `${base}/domains`, label: 'Domain & SSL', icon: Globe },
        { href: `${base}/ftp`, label: 'Akun FTP', icon: Network },
        { href: `${base}/backups`, label: 'Backup', icon: ArchiveRestore },
        { href: `${base}/terminal`, label: 'Terminal', icon: TerminalSquare },
    ]
    return (
        <AppShell
            title={`Panel · ${service.domain}`}
            accent="slate"
            menu={menu}
            backHref="/client"
            backLabel="Client Area"
            footer={
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                    <p className="font-bold text-slate-900">{service.plan}</p>
                    <p className="mt-0.5 truncate">{service.username}@{service.domain}</p>
                </div>
            }
        >
            <Head title={`${title} – ${service.domain}`} />
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">{service.domain}</p>
                    <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{title}</h1>
                </div>
                {action}
            </div>
            <div className="space-y-6">{children}</div>
        </AppShell>
    )
}
