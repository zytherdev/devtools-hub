'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { generateOpenApi } from './logic'

type ParameterDraft = {
  name: string
  in: 'path' | 'query' | 'header' | 'cookie'
  required: boolean
  description: string
  type: 'string' | 'integer' | 'number' | 'boolean'
}

type EndpointDraft = {
  path: string
  method: string
  summary: string
  responseDescription: string
  responseSchema: string
  parameters: ParameterDraft[]
}

const initialEndpoint = (): EndpointDraft => ({
  path: '/users',
  method: 'get',
  summary: 'List users',
  responseDescription: 'Successful response',
  responseSchema: '{\n  "type": "array",\n  "items": {\n    "type": "object",\n    "properties": {\n      "id": { "type": "integer" },\n      "name": { "type": "string" }\n    }\n  }\n}',
  parameters: [],
})

const controlClass = 'min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
const labelClass = 'mb-1.5 block text-sm font-medium text-primary'

export default function Tool() {
  const [title, setTitle] = useState('Example API')
  const [version, setVersion] = useState('1.0.0')
  const [description, setDescription] = useState('')
  const [servers, setServers] = useState('https://api.example.com')
  const [endpoints, setEndpoints] = useState<EndpointDraft[]>([initialEndpoint()])
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function updateEndpoint(index: number, patch: Partial<EndpointDraft>) {
    setEndpoints(current => current.map((endpoint, itemIndex) => itemIndex === index ? { ...endpoint, ...patch } : endpoint))
    setOutput('')
    setError('')
  }

  function updateParameter(endpointIndex: number, parameterIndex: number, patch: Partial<ParameterDraft>) {
    setEndpoints(current => current.map((endpoint, itemIndex) => itemIndex !== endpointIndex ? endpoint : {
      ...endpoint,
      parameters: endpoint.parameters.map((parameter, index) => index === parameterIndex ? { ...parameter, ...patch } : parameter),
    }))
    setOutput('')
    setError('')
  }

  function addEndpoint() {
    setEndpoints(current => [...current, { ...initialEndpoint(), path: `/resource-${current.length + 1}`, summary: '' }])
    setOutput('')
    setError('')
  }

  function addParameter(endpointIndex: number) {
    setEndpoints(current => current.map((endpoint, index) => index === endpointIndex ? {
      ...endpoint,
      parameters: [...endpoint.parameters, { name: '', in: 'query', required: false, description: '', type: 'string' }],
    } : endpoint))
    setOutput('')
    setError('')
  }

  function removeParameter(endpointIndex: number, parameterIndex: number) {
    setEndpoints(current => current.map((endpoint, index) => index === endpointIndex ? {
      ...endpoint,
      parameters: endpoint.parameters.filter((_, itemIndex) => itemIndex !== parameterIndex),
    } : endpoint))
    setOutput('')
    setError('')
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setCopied(false)
    try {
      const input = {
        title,
        version,
        ...(description ? { description } : {}),
        servers: servers.split(/\r?\n/).map(server => server.trim()).filter(Boolean),
        endpoints: endpoints.map((endpoint, index) => {
          let responseSchema: unknown
          try {
            responseSchema = JSON.parse(endpoint.responseSchema)
          } catch (cause) {
            throw new Error(`Endpoint ${index + 1}: invalid response JSON Schema${cause instanceof Error ? ` (${cause.message})` : ''}.`)
          }
          return {
            path: endpoint.path,
            method: endpoint.method,
            summary: endpoint.summary,
            responseDescription: endpoint.responseDescription,
            responseSchema,
            parameters: endpoint.parameters.map(parameter => ({
              name: parameter.name,
              in: parameter.in,
              required: parameter.required,
              ...(parameter.description ? { description: parameter.description } : {}),
              schema: { type: parameter.type },
            })),
          }
        }),
      }
      setOutput(generateOpenApi(JSON.stringify(input)))
    } catch (cause) {
      setOutput('')
      setError(cause instanceof Error ? cause.message : 'Could not generate the OpenAPI document.')
    }
  }

  async function copyOutput() {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was denied by this browser.')
    }
  }

  function downloadOutput() {
    if (!output) return
    const url = URL.createObjectURL(new Blob([output], { type: 'application/json;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'openapi.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <form onSubmit={generate} className="space-y-4">
        <section className="tool-panel space-y-4 p-4 sm:p-5" aria-labelledby="openapi-info-title">
          <div>
            <h2 id="openapi-info-title" className="text-base font-semibold text-primary">API details</h2>
            <p className="mt-1 text-sm text-secondary">Define the API metadata and one or more base URLs. Processing stays in your browser.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="openapi-title" className={labelClass}>API title</label>
              <input id="openapi-title" value={title} onChange={event => { setTitle(event.target.value); setOutput('') }} className={controlClass} required maxLength={128} />
            </div>
            <div>
              <label htmlFor="openapi-version" className={labelClass}>Version</label>
              <input id="openapi-version" value={version} onChange={event => { setVersion(event.target.value); setOutput('') }} className={controlClass} required maxLength={64} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="openapi-description" className={labelClass}>Description <span className="font-normal text-secondary">(optional)</span></label>
              <textarea id="openapi-description" value={description} onChange={event => { setDescription(event.target.value); setOutput('') }} rows={2} maxLength={2000} className={`${controlClass} resize-y`} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="openapi-servers" className={labelClass}>Server URLs <span className="font-normal text-secondary">(one per line)</span></label>
              <textarea id="openapi-servers" value={servers} onChange={event => { setServers(event.target.value); setOutput('') }} rows={2} className={`${controlClass} resize-y font-mono`} aria-describedby="openapi-servers-help" />
              <p id="openapi-servers-help" className="mt-1 text-xs text-secondary">Use absolute HTTP or HTTPS URLs. The generator does not contact these servers.</p>
            </div>
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="openapi-endpoints-title">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="openapi-endpoints-title" className="text-base font-semibold text-primary">Endpoints</h2>
              <p className="mt-1 text-sm text-secondary">Configure each method, route, parameters, and successful response.</p>
            </div>
            <button type="button" onClick={addEndpoint} className="btn btn-outline min-h-10 text-sm">Add endpoint</button>
          </div>
          {endpoints.map((endpoint, endpointIndex) => (
            <fieldset key={endpointIndex} className="tool-panel min-w-0 space-y-4 p-4 sm:p-5">
              <legend className="px-1 text-sm font-semibold text-primary">Endpoint {endpointIndex + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
                <div>
                  <label htmlFor={`endpoint-${endpointIndex}-method`} className={labelClass}>Method</label>
                  <select id={`endpoint-${endpointIndex}-method`} value={endpoint.method} onChange={event => updateEndpoint(endpointIndex, { method: event.target.value })} className={controlClass}>
                    {['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'].map(method => <option key={method} value={method}>{method.toUpperCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor={`endpoint-${endpointIndex}-path`} className={labelClass}>Path</label>
                  <input id={`endpoint-${endpointIndex}-path`} value={endpoint.path} onChange={event => updateEndpoint(endpointIndex, { path: event.target.value })} className={`${controlClass} font-mono`} placeholder="/users/{userId}" required />
                  <p className="mt-1 text-xs text-secondary">Use {'{parameterName}'} to declare a required path parameter.</p>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`endpoint-${endpointIndex}-summary`} className={labelClass}>Operation summary</label>
                  <input id={`endpoint-${endpointIndex}-summary`} value={endpoint.summary} onChange={event => updateEndpoint(endpointIndex, { summary: event.target.value })} className={controlClass} maxLength={256} />
                </div>
              </div>

              <div className="rounded-lg border border-border p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-primary">Operation parameters</h3>
                    <p className="mt-1 text-xs text-secondary">Add query, header, cookie, or explicitly typed path parameters.</p>
                  </div>
                  <button type="button" onClick={() => addParameter(endpointIndex)} className="btn btn-outline min-h-9 px-3 text-xs">Add parameter</button>
                </div>
                {endpoint.parameters.length === 0 ? <p className="text-sm text-secondary">No extra parameters. Path placeholders are added automatically.</p> : (
                  <div className="space-y-3">
                    {endpoint.parameters.map((parameter, parameterIndex) => (
                      <div key={parameterIndex} className="grid min-w-0 gap-3 rounded-lg border border-border bg-input/30 p-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_1fr_auto]">
                        <div>
                          <label htmlFor={`endpoint-${endpointIndex}-param-${parameterIndex}-name`} className={labelClass}>Name</label>
                          <input id={`endpoint-${endpointIndex}-param-${parameterIndex}-name`} value={parameter.name} onChange={event => updateParameter(endpointIndex, parameterIndex, { name: event.target.value })} className={controlClass} required />
                        </div>
                        <div>
                          <label htmlFor={`endpoint-${endpointIndex}-param-${parameterIndex}-in`} className={labelClass}>Location</label>
                          <select id={`endpoint-${endpointIndex}-param-${parameterIndex}-in`} value={parameter.in} onChange={event => updateParameter(endpointIndex, parameterIndex, { in: event.target.value as ParameterDraft['in'] })} className={controlClass}>
                            <option value="query">Query</option><option value="header">Header</option><option value="cookie">Cookie</option><option value="path">Path</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`endpoint-${endpointIndex}-param-${parameterIndex}-type`} className={labelClass}>Schema type</label>
                          <select id={`endpoint-${endpointIndex}-param-${parameterIndex}-type`} value={parameter.type} onChange={event => updateParameter(endpointIndex, parameterIndex, { type: event.target.value as ParameterDraft['type'] })} className={controlClass}>
                            <option value="string">String</option><option value="integer">Integer</option><option value="number">Number</option><option value="boolean">Boolean</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`endpoint-${endpointIndex}-param-${parameterIndex}-description`} className={labelClass}>Description</label>
                          <input id={`endpoint-${endpointIndex}-param-${parameterIndex}-description`} value={parameter.description} onChange={event => updateParameter(endpointIndex, parameterIndex, { description: event.target.value })} className={controlClass} />
                        </div>
                        <div className="flex items-end gap-3 lg:flex-col lg:items-start lg:justify-end">
                          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-primary">
                            <input type="checkbox" checked={parameter.required || parameter.in === 'path'} disabled={parameter.in === 'path'} onChange={event => updateParameter(endpointIndex, parameterIndex, { required: event.target.checked })} className="h-4 w-4 rounded border-border accent-primary focus-visible:ring-2 focus-visible:ring-border-focus" />
                            Required
                          </label>
                          <button type="button" onClick={() => removeParameter(endpointIndex, parameterIndex)} aria-label={`Remove parameter ${parameter.name || parameterIndex + 1} from endpoint ${endpointIndex + 1}`} className="min-h-10 rounded-lg px-3 text-sm text-secondary hover:bg-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`endpoint-${endpointIndex}-response-description`} className={labelClass}>Success response description</label>
                  <input id={`endpoint-${endpointIndex}-response-description`} value={endpoint.responseDescription} onChange={event => updateEndpoint(endpointIndex, { responseDescription: event.target.value })} className={controlClass} required maxLength={256} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`endpoint-${endpointIndex}-response-schema`} className={labelClass}>Response JSON Schema</label>
                  <textarea id={`endpoint-${endpointIndex}-response-schema`} value={endpoint.responseSchema} onChange={event => updateEndpoint(endpointIndex, { responseSchema: event.target.value })} rows={8} spellCheck={false} className={`${controlClass} resize-y font-mono text-xs leading-5`} aria-describedby={`endpoint-${endpointIndex}-schema-help`} />
                  <p id={`endpoint-${endpointIndex}-schema-help`} className="mt-1 text-xs text-secondary">Enter a JSON Schema object for the application/json success response.</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => { setEndpoints(current => current.filter((_, index) => index !== endpointIndex)); setOutput('') }} disabled={endpoints.length === 1} className="min-h-10 rounded-lg px-3 text-sm text-secondary hover:bg-hover hover:text-primary disabled:cursor-not-allowed disabled:opacity-40">Remove endpoint</button>
              </div>
            </fieldset>
          ))}
        </section>

        <button type="submit" className="btn btn-primary min-h-11 px-5 text-sm"><i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Generate OpenAPI JSON</button>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-300/50 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

      <section className="tool-panel p-4 sm:p-5" aria-labelledby="openapi-output-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="openapi-output-title" className="text-base font-semibold text-primary">Generated OpenAPI 3.1 document</h2>
            <p className="mt-1 text-xs text-secondary" aria-live="polite">{output ? `${output.length.toLocaleString()} characters` : 'Generate the document to preview or download it.'}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void copyOutput()} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">{copied ? 'Copied' : 'Copy JSON'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className="btn btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-40">Download .json</button>
          </div>
        </div>
        <textarea aria-label="Generated OpenAPI JSON output" value={output} readOnly spellCheck={false} placeholder="Your OpenAPI specification will appear here…" className="min-h-64 w-full resize-y rounded-lg border border-border bg-input-readonly p-3 font-mono text-xs leading-5 text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:min-h-80" />
      </section>
    </div>
  )
}
