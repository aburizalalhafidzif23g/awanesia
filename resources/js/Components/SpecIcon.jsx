import { Cpu, MemoryStick, HardDrive, Globe, Database, Network, TerminalSquare, Container } from 'lucide-react'

const ICONS = { cpu: Cpu, ram: MemoryStick, disk: HardDrive, site: Globe, db: Database, ftp: Network, terminal: TerminalSquare, docker: Container }

export default function SpecIcon({ name, className = 'h-4 w-4' }) {
    const Icon = ICONS[name] || Globe
    return <Icon className={className} />
}
