import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import MwsLiveTable from '../components/MwsLiveTable.jsx'

export default Node.create({
    name: 'mwsTable',

    group: 'block',

    atom: true,

    selectable: true,

    addAttributes() {
        return {
            tableId: {
                default: 'dstgHCFoBNT5iVFp10',
            },
            viewId: {
                default: 'viwLAJgFiVwJY',
            },
        }
    },

    parseHTML() {
        return [{ tag: 'mws-live-table' }]
    },

    renderHTML({ HTMLAttributes }) {
        return ['mws-live-table', mergeAttributes(HTMLAttributes)]
    },

    addNodeView() {
        return ReactNodeViewRenderer(MwsLiveTable)
    },
})