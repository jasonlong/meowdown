import type { WikiBlockEmbedAttrs } from '@meowdown/core'
import type { ReactNodeViewProps } from '@prosekit/react'
import { Component, type ReactElement, type ReactNode } from 'react'

import type { WikiBlockEmbedRenderer, WikiBlockEmbedRenderProps } from './types.ts'

interface WikiBlockEmbedBoundaryProps {
  readonly source: string
  readonly children: ReactNode
}

interface WikiBlockEmbedBoundaryState {
  readonly failed: boolean
}

/** Contains host renderer failures so the authored source remains recoverable. */
class WikiBlockEmbedBoundary extends Component<
  WikiBlockEmbedBoundaryProps,
  WikiBlockEmbedBoundaryState
> {
  override state: WikiBlockEmbedBoundaryState = { failed: false }

  static getDerivedStateFromError(): WikiBlockEmbedBoundaryState {
    return { failed: true }
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.source : this.props.children
  }
}

function WikiBlockEmbedHost({
  renderer,
  payload,
}: {
  readonly renderer: WikiBlockEmbedRenderer
  readonly payload: WikiBlockEmbedRenderProps
}): ReactNode {
  return renderer(payload)
}

export function WikiBlockEmbedRender({
  renderer,
  payload,
  source,
}: {
  readonly renderer: WikiBlockEmbedRenderer
  readonly payload: WikiBlockEmbedRenderProps
  readonly source: string
}): ReactElement {
  return (
    <WikiBlockEmbedBoundary key={source} source={source}>
      <WikiBlockEmbedHost renderer={renderer} payload={payload} />
    </WikiBlockEmbedBoundary>
  )
}

export interface WikiBlockEmbedViewProps extends ReactNodeViewProps {
  renderWikiBlockEmbed?: WikiBlockEmbedRenderer
}

/** Source-backed editor node view for a host-rendered block embed. */
export function WikiBlockEmbedView({
  node,
  renderWikiBlockEmbed,
}: WikiBlockEmbedViewProps): ReactElement {
  const attrs = node.attrs as WikiBlockEmbedAttrs
  const content = renderWikiBlockEmbed ? (
    <WikiBlockEmbedRender
      renderer={renderWikiBlockEmbed}
      payload={{ target: attrs.target, display: attrs.display, interactive: true }}
      source={attrs.source}
    />
  ) : (
    attrs.source
  )
  return (
    <div
      className="md-wiki-block-embed-view"
      data-wiki-block-embed-target={attrs.target}
      contentEditable={false}
    >
      {content}
    </div>
  )
}
