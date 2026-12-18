import { useState } from 'react'
import { Head } from '@inertiajs/react'
import Navbar from '@/Components/Landing/Navbar'
import Hero from '@/Components/Landing/Hero'
import Features from '@/Components/Landing/Features'
import Pricing from '@/Components/Landing/Pricing'
import HowItWorks from '@/Components/Landing/HowItWorks'
import FAQ from '@/Components/Landing/FAQ'
import Footer from '@/Components/Landing/Footer'
import ChatWidget from '@/Components/ChatWidget'
import { Flash } from '@/Components/ui'
import { useReveal } from '@/lib/hooks'

export default function Landing({ plans }) {
    const [billing, setBilling] = useState('monthly')
    const [audience, setAudience] = useState('general')
    useReveal()
    const minPrice = Math.min(...plans.map((p) => p.monthly))

    return (
        <>
            <Head title="Hosting & Cloud Server Indonesia" />
            <Flash />
            <Navbar />
            <main>
                <Hero plans={plans} />
                <Features />
                <Pricing plans={plans} billing={billing} setBilling={setBilling} audience={audience} setAudience={setAudience} />
                <HowItWorks />
                <FAQ />
            </main>
            <Footer minPrice={minPrice} />
            <ChatWidget billing={billing} />
        </>
    )
}
