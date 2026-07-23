import { defineNodeSpec, type Extension } from '@prosekit/core'
import type { Attrs } from '@prosekit/pm/model'

import { parseWikiEmbed, type WikiEmbedResolver } from './wiki-embed.ts'

/** Source-backed attributes for a standalone wiki block embed. */
export interface WikiBlockEmbedAttrs extends Attrs {
  /** Exact paragraph source, excluding its line ending. */
  source: string
  /** Parsed wiki target. */
  target: string
  /** Optional authored display suffix. */
  display: string
}

/** A standalone block embed recognized by a host resolver. */
export interface ParsedWikiBlockEmbed extends WikiBlockEmbedAttrs {}

const STANDALONE_WIKI_EMBED = /^[ \t]*(!\[\[[^\]\n]+\]\])[ \t]*$/

/**
 * Recognize a sole-paragraph wiki embed only when the host classifies it as a
 * block. Inline and unresolved embeds deliberately remain ordinary source.
 */
export function parseWikiBlockEmbed(
  source: string,
  resolveWikiEmbed?: WikiEmbedResolver,
): ParsedWikiBlockEmbed | undefined {
  const match = STANDALONE_WIKI_EMBED.exec(source)
  if (!match) return
  const parsed = parseWikiEmbed(match[1])
  if (resolveWikiEmbed?.(parsed)?.kind !== 'block') return
  return { source, target: parsed.target, display: parsed.display }
}

/** ProseMirror node for a source-backed, host-rendered standalone block embed. */
export function defineWikiBlockEmbed(): Extension<{
  Nodes: { wikiBlockEmbed: WikiBlockEmbedAttrs }
}> {
  return defineNodeSpec({
    name: 'wikiBlockEmbed',
    group: 'block',
    atom: true,
    selectable: true,
    attrs: {
      source: { default: '' },
      target: { default: '' },
      display: { default: '' },
    },
    parseDOM: [
      {
        tag: 'div[data-meowdown-wiki-block-embed]',
        getAttrs: (element) => {
          if (!(element instanceof HTMLElement)) return false
          return {
            source: element.dataset.source ?? '',
            target: element.dataset.target ?? '',
            display: element.dataset.display ?? '',
          }
        },
      },
    ],
    toDOM(node) {
      const attrs = node.attrs as WikiBlockEmbedAttrs
      return [
        'div',
        {
          'data-meowdown-wiki-block-embed': '',
          'data-source': attrs.source,
          'data-target': attrs.target,
          'data-display': attrs.display,
          contenteditable: 'false',
        },
        attrs.source,
      ]
    },
  })
}
