# Currency converter

**Status:** Implemented

Convert a value using either a user-supplied rate or an indicative Frankfurter reference rate. The dedicated interface uses the currency's standard number of fraction digits by default; a custom precision from 0 to 6 is available. The standalone `run(input, options)` processor accepts a finite decimal value up to 100 characters and returns JSON.

## Reference-rate mode

When you explicitly press **Convert** in Reference rate mode, the browser requests `GET https://api.frankfurter.dev/v2/rate/{base}/{quote}`. Only the three-letter currency pair is sent; the amount is multiplied locally and is never sent to the provider. No lookup runs when the page opens. The result shows its rate date and source.

Frankfurter provides reference data sourced from central banks and other institutions. Rates are not live market quotes, may lag or be revised, and have no service-level guarantee. Do not use this tool for trading, tax, or accounting decisions.

## Custom rate and local processor

In Custom rate mode, provide the target-currency amount for one unit of the source currency (for example, `1 USD = 0.92 EUR`). This mode makes no network request. The logic API defaults to `USD`, `EUR`, and a rate of `1` only for backward-compatible programmatic use; that rate is a placeholder, not a recommendation. Supply a rate appropriate to your use case.

The calculation multiplies decimal strings using integer arithmetic and rounds half away from zero to avoid binary floating-point surprises. `from` and `to` must be three ASCII letters. The `run` API accepts decimal notation (not exponent notation) for the amount and rate; precision must be an integer from 0 to 6.

## Privacy

Conversion amounts remain in the browser. In reference mode, the browser contacts Frankfurter only after the user requests a conversion; only the currency codes are included in the URL. The provider's service receives the pair and ordinary network metadata. Custom-rate mode is fully local.

## Files

- [definition.ts](definition.ts): tool metadata and programmatic defaults.
- [logic.ts](logic.ts): exact-decimal local calculation and bounded reference-rate lookup.
- [Tool.tsx](Tool.tsx): dedicated converter interface.
- Focused tests: [tests/tools/currency-converter.test.cjs](../../../tests/tools/currency-converter.test.cjs).
