import '../css/app.css'
import { createInertiaApp } from '@inertiajs/react'
import { createRoot } from 'react-dom/client'

const pages = import.meta.glob('./Pages/**/*.jsx')

createInertiaApp({
    title: (title) => (title ? `${title} · Awanesia` : 'Awanesia – Hosting & Cloud Server Indonesia'),
    resolve: async (name) => {
        const page = pages[`./Pages/${name}.jsx`]
        if (!page) throw new Error(`Halaman tidak ditemukan: ${name}`)
        return (await page()).default
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />)
    },
    progress: { color: '#4f46e5' },
})
