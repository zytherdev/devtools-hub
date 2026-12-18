import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PageIntro } from '@/app/components/PageIntro'
import { JsonLd } from '@/app/components/JsonLd'
import { allTools } from '@/app/lib/utils/tools'
import { absoluteUrl, createPageMetadata, createToolSeoDescription, createToolSeoTitle } from '@/app/lib/seo'
import { toolComponents } from '@/app/tools/componentRegistry'

const toolsBySlug = new Map(allTools.map(tool => [tool.id, tool]))
type ToolPageProps = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return allTools.map(tool => ({ slug: tool.id }))
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params
  const tool = toolsBySlug.get(slug)
  if (!tool) notFound()
  const seoDescription = createToolSeoDescription(tool.name, tool.description)
  return createPageMetadata({
    title: createToolSeoTitle(tool.name),
    description: seoDescription,
    path: tool.href,
    noIndex: tool.status !== 'implemented',
    keywords: [`${tool.name} online`, `${tool.name} tool`, 'free developer tool', 'online developer utilities'],
  })
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { slug } = await params
  const tool = toolsBySlug.get(slug)
  const ToolComponent = toolComponents[slug as keyof typeof toolComponents]
  if (!tool || !ToolComponent) notFound()
  const seoDescription = createToolSeoDescription(tool.name, tool.description)

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: tool.name,
        description: seoDescription,
        url: absoluteUrl(tool.href),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: tool.name, item: absoluteUrl(tool.href) },
        ],
      }} />
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-7 flex items-center gap-2 text-xs text-secondary">
        <Link href="/" className="hover:text-primary">Tools</Link>
        <i className="fa-solid fa-chevron-right text-[9px]" aria-hidden="true" />
        <span className="text-primary">{tool.name}</span>
      </div>
      <PageIntro title={tool.name} description={tool.description} icon={tool.icon} color={tool.color} status={tool.status} />
      <ToolComponent />
    </main>
    </>
  )
}
