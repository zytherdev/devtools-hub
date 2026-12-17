import type { Metadata } from 'next'
import Link from 'next/link'
import { categories } from '@/app/lib/utils/tools'
import { notFound } from 'next/navigation'
import { CategoryTools } from '@/app/components/CategoryTools'
import { JsonLd } from '@/app/components/JsonLd'
import { PageIntro } from '@/app/components/PageIntro'
import { absoluteUrl, createPageMetadata } from '@/app/lib/seo'

type CategoryPageProps = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return categories.map(category => ({ slug: category.id }))
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params
  const category = categories.find(item => item.id === slug)
  if (!category) notFound()
  return createPageMetadata({
    title: `${category.name} Tools`,
    description: `Explore ${category.tools.length} ${category.name.toLowerCase()} developer tools. Format, inspect, convert, and generate code and data online.`,
    path: `/category/${category.id}`,
    keywords: [`${category.name} tools`, `${category.name} online`, 'free developer tools', 'online utilities'],
  })
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params
  const category = categories.find(item => item.id === slug)
  if (!category) notFound()

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: category.name,
        description: `${category.tools.length} developer tools in ${category.name}.`,
        url: absoluteUrl(`/category/${category.id}`),
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: category.tools.map((tool, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: tool.name,
            url: absoluteUrl(tool.href),
          })),
        },
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: category.name, item: absoluteUrl(`/category/${category.id}`) },
        ],
      }} />
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-xs text-secondary">
        <Link href="/" className="hover:text-primary">All tools</Link>
        <i className="fa-solid fa-chevron-right text-[9px]" aria-hidden="true" />
        <span className="text-primary">{category.name}</span>
      </nav>
      <PageIntro title={category.name} description={`${category.tools.length} catalog entries in this category. Search the collection or switch between grid and list view.`} icon={category.icon} color={category.color} eyebrow="Category" />
      <CategoryTools tools={category.tools} />
    </main>
    </>
  )
}
