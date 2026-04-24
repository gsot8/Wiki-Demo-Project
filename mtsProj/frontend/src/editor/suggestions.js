import { ReactRenderer } from '@tiptap/react'
import tippy from 'tippy.js'
import CommandsList from '../components/CommandsList.jsx'

const DEFAULT_TABLE_ID = 'dstgHCFoBNT5iVFp10'
const DEFAULT_VIEW_ID = 'viwLAJgFiVwJY'

function createItems(query) {
    const normalized = query.toLowerCase()

    return [
        {
            title: 'Заголовок 1',
            description: 'Большой заголовок страницы',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run()
            },
        },
        {
            title: 'Заголовок 2',
            description: 'Средний заголовок',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run()
            },
        },
        {
            title: 'Маркированный список',
            description: 'Список с точками',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).toggleBulletList().run()
            },
        },
        {
            title: 'Нумерованный список',
            description: 'Список с числами',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).toggleOrderedList().run()
            },
        },
        {
            title: 'Цитата',
            description: 'Вставить blockquote',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).toggleBlockquote().run()
            },
        },
        {
            title: 'Разделитель',
            description: 'Горизонтальная линия',
            command: ({ editor, range }) => {
                editor.chain().focus().deleteRange(range).setHorizontalRule().run()
            },
        },
        {
    title: 'Вики-ссылка',
    description: 'Связать с другой страницей',
    command: ({ editor, range }) => {
        const pageId = window.prompt('Введите ID страницы для ссылки:');
        if (pageId) {
            editor
                .chain()
                .focus()
                .deleteRange(range) // Удаляем символ "/"
                .insertContent([
                    {
                        type: 'text',
                        text: `[[Страница ${pageId}]]`,
                        marks: [
                            {
                                type: 'link',
                                attrs: { href: `/api/pages/${pageId}` },
                            },
                        ],
                    },
                    {
                        type: 'text',
                        text: ' ', // Пробел после ссылки, чтобы можно было писать дальше
                    }
                ])
                .run();
        }
    },
},
        {
            title: 'MWS Таблица',
            description: 'Вставить живую внешнюю таблицу',
            command: ({ editor, range }) => {
                editor
                    .chain()
                    .focus()
                    .deleteRange(range)
                    .insertContent({
                        type: 'mwsTable',
                        attrs: {
                            tableId: DEFAULT_TABLE_ID,
                            viewId: DEFAULT_VIEW_ID,
                        },
                    })
                    .run()
            },
        },
    ].filter((item) => item.title.toLowerCase().includes(normalized))
}

export default {
    items: ({ query }) => createItems(query),

    command: ({ editor, range, props }) => {
        // props — это тот самый объект (item), на который вы нажали
        // Вызываем функцию command, которую мы описали внутри createItems
        props.command({ editor, range });
    },

    render: () => {
        let component
        let popup

        return {
            onStart: (props) => {
                component = new ReactRenderer(CommandsList, {
                    props,
                    editor: props.editor,
                })

                popup = tippy('body', {
                    getReferenceClientRect: props.clientRect,
                    appendTo: () => document.body,
                    content: component.element,
                    showOnCreate: true,
                    interactive: true,
                    trigger: 'manual',
                    placement: 'bottom-start',
                })
            },

            onUpdate(props) {
                component.updateProps(props)

                if (popup?.[0]) {
                    popup[0].setProps({
                        getReferenceClientRect: props.clientRect,
                    })
                }
            },

            onKeyDown(props) {
                if (props.event.key === 'Escape') {
                    popup?.[0]?.hide()
                    return true
                }

                return component.ref?.onKeyDown(props) || false
            },

            onExit() {
                popup?.[0]?.destroy()
                component?.destroy()
            },
        }
    },
}