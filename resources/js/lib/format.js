export const formatRupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-')

export const fmtDateTime = (d) =>
    d ? new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'

export const fmtBytes = (b) => {
    if (!b) return '0 B'
    const u = ['B', 'KB', 'MB', 'GB']
    const i = Math.min(u.length - 1, Math.floor(Math.log(b) / Math.log(1024)))
    return `${(b / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`
}

export const cycleLabel = (c) => (c === 'yearly' ? 'Tahunan' : 'Bulanan')

export const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`
