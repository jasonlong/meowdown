import type { Extension } from '@prosekit/core'
import { defineReactNodeView, type ReactNodeViewComponent } from '@prosekit/react'

import type { WikiBlockEmbedRenderer } from '../components/types.ts'
import { WikiBlockEmbedView } from '../components/wiki-block-embed-view.tsx'

/** Add the React host slot for source-backed standalone wiki block embeds. */
export function defineWikiBlockEmbedView(renderWikiBlockEmbed?: WikiBlockEmbedRenderer): Extension {
  const Component: ReactNodeViewComponent = (props) => (
    <WikiBlockEmbedView {...props} renderWikiBlockEmbed={renderWikiBlockEmbed} />
  )
  return defineReactNodeView({ name: 'wikiBlockEmbed', component: Component })
}
