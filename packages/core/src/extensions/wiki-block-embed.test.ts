import { describe, expect, it, vi } from 'vitest'

import { markdownToDoc } from '../converters/md-to-pm.ts'
import { docToMarkdown } from '../converters/pm-to-md.ts'

import { parseWikiBlockEmbed } from './wiki-block-embed.ts'
import type { WikiEmbedResolver } from './wiki-embed.ts'

const resolveBlock: WikiEmbedResolver = ({ target }) =>
  target.includes('#^') ? { kind: 'block' } : undefined

describe('parseWikiBlockEmbed', () => {
  it('recognizes only sole-paragraph embeds claimed as blocks', () => {
    expect(parseWikiBlockEmbed(' ![[Notes/Plan#^alpha]] ', resolveBlock)).toEqual({
      source: ' ![[Notes/Plan#^alpha]] ',
      target: 'Notes/Plan#^alpha',
      display: '',
    })
    expect(parseWikiBlockEmbed('before ![[Notes/Plan#^alpha]]', resolveBlock)).toBeUndefined()
    expect(parseWikiBlockEmbed('![[Notes/Plan]]', resolveBlock)).toBeUndefined()
  })

  it('calls the pure resolver with the parsed payload', () => {
    const resolver = vi.fn(resolveBlock)
    parseWikiBlockEmbed('![[Plan#^alpha|Context]]', resolver)
    expect(resolver).toHaveBeenCalledWith({
      target: 'Plan#^alpha',
      display: 'Context',
      width: null,
      height: null,
    })
  })
})

describe('wikiBlockEmbed document node', () => {
  it('is a structurally standalone block and preserves exact source', () => {
    const markdown = 'Before\n\n![[Plan#^alpha]]\n\nAfter\n'
    const doc = markdownToDoc(markdown, { resolveWikiEmbed: resolveBlock })
    expect(doc.child(1).type.name).toBe('wikiBlockEmbed')
    expect(doc.child(1).isBlock).toBe(true)
    expect(doc.child(1).attrs.source).toBe('![[Plan#^alpha]]')
    expect(docToMarkdown(doc)).toBe(markdown)
  })

  it('leaves inline claimed targets as literal paragraph text', () => {
    const markdown = 'Before ![[Plan#^alpha]] after\n'
    const doc = markdownToDoc(markdown, { resolveWikiEmbed: resolveBlock })
    expect(doc.firstChild?.type.name).toBe('paragraph')
    expect(docToMarkdown(doc)).toBe(markdown)
  })
})
