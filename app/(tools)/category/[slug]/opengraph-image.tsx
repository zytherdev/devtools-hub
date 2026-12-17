import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { SocialCard } from '@/app/components/SocialCard'
import { categories } from '@/app/lib/utils/tools'

export const alt = 'DevTools Hub developer tools category'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
  return categories.map(category => ({ slug: category.id }))
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const category = categories.find(item => item.id === slug)
  if (!category) notFound()
  return new ImageResponse(
    <SocialCard title={category.name} description={`${category.tools.length} focused tools to format, inspect, convert, and generate code and data.`} eyebrow="Developer tools category" />,
    size,
  )
}
