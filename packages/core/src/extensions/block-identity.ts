import type { ProseMirrorNode, ResolvedPos } from '@prosekit/pm/model'
import type { Command, EditorState } from '@prosekit/pm/state'

import { getTextblockDisplayText } from '../utils/display-text.ts'

import { isBlockId, type MeowdownListAttrs } from './list.ts'
import { isNodeOfType } from './node-names.ts'

/** One list item exposed through the editor handle. */
export interface EditorBlock {
  readonly kind: 'listItem'
  readonly id: string | null
  readonly ordinal: number
  readonly text: string
}

/** A position-verified locator for a list item in the current document. */
export interface BlockLocator {
  readonly ordinal: number
  readonly expectedText: string
}

/** A durable ID or transient position used to reveal a list item. */
export type BlockRevealTarget = { readonly id: string } | BlockLocator

interface LocatedBlock extends EditorBlock {
  readonly node: ProseMirrorNode
  readonly position: number
}

function normalizedText(value: string): string {
  return value.normalize('NFKC').trim().replaceAll(/\s+/g, ' ')
}

function displayText(node: ProseMirrorNode): string {
  const lead = node.firstChild
  return lead === null ? '' : getTextblockDisplayText(lead)
}

function blocksIn(doc: ProseMirrorNode): LocatedBlock[] {
  const blocks: LocatedBlock[] = []
  doc.descendants((node, position) => {
    if (!isNodeOfType(node, 'list')) return true
    const attrs = node.attrs as MeowdownListAttrs
    blocks.push({
      kind: 'listItem',
      id: typeof attrs.blockId === 'string' ? attrs.blockId : null,
      ordinal: blocks.length,
      text: displayText(node),
      node,
      position,
    })
    return true
  })
  return blocks
}

function enclosingListPosition(position: ResolvedPos): number | null {
  for (let depth = position.depth; depth > 0; depth -= 1) {
    if (isNodeOfType(position.node(depth), 'list')) {
      return position.before(depth)
    }
  }
  return null
}

function activeBlock(state: EditorState, blocks: readonly LocatedBlock[]): LocatedBlock | null {
  const fromPosition = enclosingListPosition(state.selection.$from)
  if (fromPosition === null) return null
  const toPosition = enclosingListPosition(state.selection.$to)
  if (toPosition !== fromPosition) return null
  return blocks.find((block) => block.position === fromPosition) ?? null
}

function blockAtLocator(
  blocks: readonly LocatedBlock[],
  locator: BlockLocator,
): LocatedBlock | null {
  const block = blocks[locator.ordinal]
  return block !== undefined && normalizedText(block.text) === normalizedText(locator.expectedText)
    ? block
    : null
}

/** Return the selected list item, refusing selections spanning list items. */
export function getActiveEditorBlock(state: EditorState): EditorBlock | null {
  const block = activeBlock(state, blocksIn(state.doc))
  if (block === null) return null
  const { node: _node, position: _position, ...result } = block
  return result
}

/** Resolve a reveal target to a list-node position, refusing duplicate IDs. */
export function findBlockPosition(doc: ProseMirrorNode, target: BlockRevealTarget): number | null {
  const blocks = blocksIn(doc)
  if ('id' in target) {
    const matches = blocks.filter((block) => block.id === target.id)
    return matches.length === 1 ? matches[0].position : null
  }
  return blockAtLocator(blocks, target)?.position ?? null
}

function assignBlockId(
  state: EditorState,
  dispatch: Parameters<Command>[1],
  block: LocatedBlock,
  id: string,
): boolean {
  if (!isBlockId(id)) return false
  const blocks = blocksIn(state.doc)
  if (blocks.some((candidate) => candidate.position !== block.position && candidate.id === id)) {
    return false
  }
  if (block.id === id) return true
  if (dispatch) {
    dispatch(
      state.tr.setNodeMarkup(block.position, undefined, {
        ...block.node.attrs,
        blockId: id,
      }),
    )
  }
  return true
}

/** Assign an ID to the selected list item as one undoable transaction. */
export function setActiveBlockId(id: string): Command {
  return (state, dispatch) => {
    const blocks = blocksIn(state.doc)
    const block = activeBlock(state, blocks)
    return block === null ? false : assignBlockId(state, dispatch, block, id)
  }
}

/** Assign an ID to a position-verified list item as one undoable transaction. */
export function setBlockId(locator: BlockLocator, id: string): Command {
  return (state, dispatch) => {
    const blocks = blocksIn(state.doc)
    const block = blockAtLocator(blocks, locator)
    return block === null ? false : assignBlockId(state, dispatch, block, id)
  }
}
