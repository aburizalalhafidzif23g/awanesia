// fetch JSON ke backend Laravel dengan token CSRF dari cookie XSRF-TOKEN.
const xsrf = () => decodeURIComponent((document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/) || [])[1] || '')

export async function http(url, { method = 'GET', body } = {}) {
    const res = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrf(),
        },
        body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
        const first = data.errors ? Object.values(data.errors)[0]?.[0] : null
        throw new Error(first || data.message || 'Terjadi kesalahan. Coba lagi.')
    }
    return data
}
