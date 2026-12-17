import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { SocialCard } from '@/app/components/SocialCard'
import { allTools } from '@/app/lib/utils/tools'

export const alt = 'DevTools Hub online developer tool'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
  return allTools.map(tool => ({ slug: tool.id }))
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tool = allTools.find(item => item.id === slug)
  if (!tool) notFound()
  return new ImageResponse(
    <SocialCard title={tool.name} description={tool.description} eyebrow={`${tool.categoryId} developer tool`} />,
    size,
  )
}
