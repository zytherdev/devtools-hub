import { ImageResponse } from 'next/og'
import { SocialCard } from '@/app/components/SocialCard'

export const alt = 'DevTools Hub — free online developer tools'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    <SocialCard title="Developer tools, ready in your browser" description="Format, inspect, convert, and generate code and data with focused online utilities." />,
    size,
  )
}
