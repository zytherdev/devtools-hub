import type { Metadata } from 'next'
import { ContentPage } from '@/app/components/ContentPage'
import { createPageMetadata, DEFAULT_SOCIAL_IMAGE } from '@/app/lib/seo'

export const metadata: Metadata = createPageMetadata({
  title: 'Privacy Policy',
  description: 'How DevTools Hub handles tool input, local preferences, hosting requests, and third-party assets.',
  path: '/privacy',
  imagePath: DEFAULT_SOCIAL_IMAGE,
  keywords: ['DevTools Hub privacy policy', 'developer tool privacy', 'browser-based tools data handling'],
})

export default function PrivacyPage() {
  return (
    <ContentPage
      title="Privacy Policy"
      description="How the site handles information when you browse and use its developer tools."
      icon="fa-solid fa-shield-halved"
      color="var(--color-accent)"
    >
      <p className="text-xs text-secondary">Last updated: <time dateTime="2026-11-10">November 10, 2026</time></p>

      <section className="tool-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-primary">Tool input</h2>
        <p className="mt-3 text-sm leading-6 text-secondary">Tools that perform local transformations process the input in your browser and do not intentionally upload or store that input. Some catalog entries may require an external lookup; a tool must identify that behavior before sending a query to a provider. Do not paste secrets into a tool unless you have reviewed its behavior and trust your device and browser environment.</p>
      </section>

      <section className="tool-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-primary">Local preferences</h2>
        <p className="mt-3 text-sm leading-6 text-secondary">The current interface saves your theme preference in browser storage so it can be restored on a later visit. Clearing site data in your browser removes that preference. Tool input and output are not intended to be saved by the app.</p>
      </section>

      <section className="tool-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-primary">Hosting and third-party resources</h2>
        <p className="mt-3 text-sm leading-6 text-secondary">The website is delivered over the internet. Its hosting, network, or security providers may receive standard request metadata such as an IP address, requested URL, timestamp, and browser information under their own policies. Font Awesome styles and icons are bundled with the app, so the layout does not request them from cdnjs. This repository does not configure an analytics SDK, but production hosting and deployment settings are managed separately.</p>
      </section>

      <section className="tool-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-primary">Currency reference lookup</h2>
        <p className="mt-3 text-sm leading-6 text-secondary">If you explicitly request a reference-rate conversion, the browser contacts Frankfurter with the source and target currency codes. The amount is calculated locally and is not sent to Frankfurter. The provider receives the currency pair and ordinary network metadata. Custom-rate conversions do not make this request. Reference rates are indicative, not live market quotes.</p>
      </section>

      <section className="tool-panel p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-primary">Your choices and contact</h2>
        <p className="mt-3 text-sm leading-6 text-secondary">You can clear browser storage, stop using the site, or avoid tools that make an external request. For questions about this policy or to report a data-flow concern, open an issue in the <a href="https://github.com/zytherdev/devtools-hub/issues" target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">project repository</a>.</p>
      </section>

      <p className="text-xs leading-5 text-secondary">This page describes the application code and known asset requests; it does not replace the privacy notices of the hosting provider or third-party services.</p>
    </ContentPage>
  )
}
