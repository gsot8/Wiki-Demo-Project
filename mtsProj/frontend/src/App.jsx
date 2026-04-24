import React, { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import debounce from 'lodash/debounce'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Extension } from '@tiptap/core'
import Suggestion from '@tiptap/suggestion'
import Link from '@tiptap/extension-link'

import MwsTableExtension from './editor/MwsTableExtension.js'
import suggestionOptions from './editor/suggestions.js'

const DEFAULT_TABLE_ID = 'dstgHCFoBNT5iVFp10'
const DEFAULT_VIEW_ID = 'viwLAJgFiVwJY'

const SlashCommands = Extension.create({
    name: 'slash-commands',
    addOptions() {
        return {
            suggestion: {
                char: '/',
                ...suggestionOptions,
            },
        }
    },
    addProseMirrorPlugins() {
        return [
            Suggestion({
                editor: this.editor,
                ...this.options.suggestion,
            }),
        ]
    },
})

const EditorShortcuts = Extension.create({
    name: 'editor-shortcuts',
    addOptions() {
        return {
            onPublish: null,
        }
    },
    addKeyboardShortcuts() {
        return {
            'Mod-Enter': () => {
                if (typeof this.options.onPublish === 'function') {
                    this.options.onPublish()
                    return true
                }
                return false
            },
            'Mod-/': () => {
                return this.editor.chain().focus().insertContent('/').run()
            },
        }
    },
})

function EmptyState({ onCreate }) {
    return (
        <div className="empty-state">
            <h2>Выбери страницу</h2>
            <p>Или создай новую страницу в боковой панели.</p>
            <button className="primary-btn" onClick={onCreate}>
                Создать страницу
            </button>
        </div>
    )
}

function App() {
    const [pages, setPages] = useState([])
    const [selectedPageId, setSelectedPageId] = useState(null)
    const [pageMeta, setPageMeta] = useState(null)
    const [loadingPages, setLoadingPages] = useState(true)
    const [loadingPage, setLoadingPage] = useState(false)
    const [summary, setSummary] = useState('')
    const [summaryLoading, setSummaryLoading] = useState(false)
    const [statusText, setStatusText] = useState('Готово')
    const [errorBanner, setErrorBanner] = useState('')
    const [draftLoaded, setDraftLoaded] = useState(false)
    const [backlinks, setBacklinks] = useState([]);
    const [manualTableId, setManualTableId] = useState('');
const [manualViewId, setManualViewId] = useState('');
const [isTableModalOpen, setIsTableModalOpen] = useState(false);

    

    const pageIdRef = React.useRef(selectedPageId);
    const isIgnoreUpdate = React.useRef(false); // Флаг, чтобы не сохранять черновик во время загрузки контента

// 2. Обновляй ref, когда меняется selectedPageId
useEffect(() => {
    pageIdRef.current = selectedPageId;
}, [selectedPageId]);


const fetchBacklinks = useCallback(async (pageId) => {
    try {
        const res = await axios.get(`/api/pages/${pageId}/backlinks`);
        setBacklinks(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
        console.error('Ошибка загрузки обратных ссылок', error);
    }
}, []);


    // Фильтруем страницы, чтобы в сайдбаре были только уникальные ID с последней версией
const uniquePages = useMemo(() => {
    const map = new Map()
    pages.forEach((page) => {
        const existing = map.get(page.id)
        if (!existing || page.version > existing.version) {
            map.set(page.id, page)
        }
    })
    return Array.from(map.values()).sort((a, b) => b.id - a.id)
}, [pages])

    const fetchPages = useCallback(async () => {
        setLoadingPages(true)
        try {
            const res = await axios.get('/api/pages')
            const items = Array.isArray(res.data) ? res.data : []
            setPages(items)

            if (!selectedPageId && items.length > 0) {
                // Берем самую свежую страницу по ID
                const latest = [...items].sort((a, b) => b.id - a.id)[0]
                setSelectedPageId(latest.id)
            }
        } catch (error) {
            console.error('Ошибка загрузки списка страниц', error)
            setErrorBanner('Не удалось загрузить список страниц.')
        } finally {
            setLoadingPages(false)
        }
    }, [selectedPageId])

    useEffect(() => {
        fetchPages()
    }, [fetchPages])

    const saveAutoDraft = useMemo(
        () =>
            debounce(async (pageId, content) => {
                try {
                    await axios.post(`/api/pages/${pageId}/draft`, content)
                    setStatusText('Черновик сохранён')
                } catch (error) {
                    console.error('Ошибка автосохранения', error)
                    setStatusText('Ошибка автосохранения')
                }
            }, 1200),
        [],
    )

    const loadPage = useCallback(
    async (pageId, editorInstance) => {
        if (!pageId || !editorInstance) return

        saveAutoDraft.cancel() // Отменяем старые сохранения
        isIgnoreUpdate.current = true // Блокируем автосохранение
        
        setLoadingPage(true)
        setErrorBanner('')
        setSummary('')
        setStatusText('Загрузка...')

        try {
            fetchBacklinks(pageId);
            const [pageRes, draftRes] = await Promise.allSettled([
                axios.get(`/api/pages/${pageId}`),
                axios.get(`/api/pages/${pageId}/draft`),
            ])

            const pageData = pageRes.status === 'fulfilled' ? pageRes.value.data : null
            const draftData = draftRes.status === 'fulfilled' ? draftRes.value.data : null

            if (!pageData) throw new Error('Страница не найдена')

            setPageMeta({
                id: pageData.id,
                title: pageData.title || 'Без названия',
                version: pageData.version ?? null,
            })

            const pageContent = pageData.content
            const draftContent = draftData?.content

            const isDraftDifferent = 
                draftContent && 
                JSON.stringify(draftContent) !== JSON.stringify(pageContent)

            if (isDraftDifferent) {
                editorInstance.commands.setContent(draftContent)
                setDraftLoaded(true)
                setStatusText('Восстановлен черновик')
            } else {
                editorInstance.commands.setContent(pageContent || '')
                setDraftLoaded(false)
                setStatusText('Загружена актуальная версия')
            }
        } catch (error) {
            console.error('Ошибка при загрузке страницы:', error)
            setErrorBanner('Не удалось загрузить страницу.')
        } finally {
            setLoadingPage(false)
            // Даем Tiptap время "прожевать" установку контента и снимаем блок
            setTimeout(() => {
                isIgnoreUpdate.current = false
            }, 100)
        }
    },
    [saveAutoDraft, fetchBacklinks], // Убрали лишние зависимости
)

    const publishPage = useCallback(async () => {
        if (!editor || !pageMeta) return

        saveAutoDraft.cancel()
        setErrorBanner('')
        setStatusText('Публикация...')

        const payload = {
            id: pageMeta.id,
            title: pageMeta.title,
            content: editor.getJSON(),
            version: pageMeta.version,
        }

        try {
            const res = await axios.post('/api/pages', payload)
            const updatedData = res.data

            setPageMeta((prev) => ({
                ...prev,
                version: updatedData?.version ?? prev.version,
                title: updatedData?.title ?? prev.title,
            }))

            setPages((prev) =>
                prev.map((page) =>
                    page.id === pageMeta.id
                        ? { ...page, title: updatedData?.title ?? pageMeta.title, version: updatedData?.version }
                        : page,
                ),
            )

            setDraftLoaded(false)
            setStatusText('Страница опубликована')
        } catch (error) {
            console.error('Ошибка публикации:', error)
            if (error?.response?.status === 409) {
                setErrorBanner('Конфликт версий: кто-то другой уже сохранил изменения. Обновите страницу.')
            } else {
                setErrorBanner('Не удалось опубликовать страницу.')
            }
            setStatusText('Ошибка публикации')
        }
    }, [pageMeta, saveAutoDraft])

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
            }),
            Link.configure({
        openOnClick: false, // Чтобы ссылка не открывалась при редактировании
        HTMLAttributes: {
            class: 'wiki-link',
        },
    }),
            MwsTableExtension,
            SlashCommands,
            EditorShortcuts.configure({
                onPublish: publishPage,
            }),
        ],
        content: '<p>Выбери страницу слева...</p>',
        editorProps: {
    attributes: { class: 'editor-content' },
    handleDOMEvents: {
        click: (view, event) => {
            const anchor = event.target.closest('a');
            if (anchor) {
                const href = anchor.getAttribute('href');
                
                // Проверяем, что это наша внутренняя ссылка
                if (href && href.startsWith('/api/pages/')) {
                    event.preventDefault(); // Остановить переход
                    event.stopPropagation(); // Остановить всплытие
                    
                    const pageId = href.split('/').pop();
                    console.log("Переход на страницу ID:", pageId); // Для отладки
                    
                    if (pageId) {
                        setSelectedPageId(Number(pageId));
                        return true; 
                    }
                }
            }
            return false;
        }
    },
    // Дополнительный слой защиты для кликов именно по маркам (ссылкам)
    handleClickOn: (view, pos, node, nodePos, event, direct) => {
        // Проверяем, есть ли ссылка в месте клика
        const attrs = view.state.doc.resolve(pos).marks().find(m => m.type.name === 'link')?.attrs;
        
        if (attrs && attrs.href && attrs.href.startsWith('/api/pages/')) {
            event.preventDefault();
            event.stopPropagation();
            
            const pageId = attrs.href.split('/').pop();
            setSelectedPageId(Number(pageId));
            return true;
        }
        return false;
    }
},
        onUpdate: ({ editor: editorInstance }) => {
            const currentId = pageIdRef.current;
            if (!currentId || isIgnoreUpdate.current) return;
            setStatusText('Есть несохранённые изменения')
            saveAutoDraft(pageMeta.id, editorInstance.getJSON())
        },
    })

    useEffect(() => {
        if (!editor || !selectedPageId) return
        loadPage(selectedPageId, editor)
    }, [editor, selectedPageId, loadPage])

    useEffect(() => {
        return () => {
            saveAutoDraft.cancel()
        }
    }, [saveAutoDraft])

    const createNewPage = async () => {
    // 1. Спрашиваем название у пользователя
    const userTitle = window.prompt('Введите название новой страницы:', 'Новая страница');
    
    // Если пользователь нажал "Отмена", прерываем создание
    if (userTitle === null) return; 

    // Очищаем ошибки и ставим статус
    setErrorBanner('');
    setStatusText('Создание страницы...');

    // Формируем контент, где H1 соответствует названию страницы
    const initialContent = {
        type: 'doc',
        content: [
            {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: userTitle || 'Без названия' }],
            },
            {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Начни писать...' }],
            },
        ],
    };

    try {
        const res = await axios.post('/api/pages', {
            title: userTitle || 'Без названия',
            content: initialContent,
            version: null,
        });

        const newPage = res.data;

        // Обновляем список и выбираем новую страницу
        setPages((prev) => [newPage, ...prev]);
        setPageMeta({
            id: newPage.id,
            title: newPage.title,
            version: newPage.version,
        });
        setSelectedPageId(newPage.id);

        if (editor) {
            editor.commands.setContent(initialContent);
        }

        setDraftLoaded(false);
        setSummary('');
        setStatusText('Страница создана');
    } catch (error) {
        console.error('Ошибка создания страницы', error);
        
        // Обрабатываем случай, если название уже занято (код 409 или 500 в зависимости от контроллера)
        if (error.response?.status === 409 || error.message.includes('409')) {
            setErrorBanner('Страница с таким названием уже существует!');
        } else {
            setErrorBanner('Не удалось создать страницу. Возможно, такое имя уже занято.');
        }
        setStatusText('Ошибка');
    }
};

    const openTableModal = async () => {
        setIsTableModalOpen(true)
        setLoadingExtTables(true)
        try {
            const res = await axios.get('/api/tables')
            // Внимание: адаптируй парсинг под реальный ответ MWS API
            // MWS (APITable/Vika) обычно возвращает структуру вроде res.data.data.nodes или res.data.data
            const data = res.data?.data;
            const tablesList = Array.isArray(data) ? data : (data?.nodes || data?.datasheets || []);
            setExternalTables(tablesList)
        } catch (error) {
            console.error('Ошибка загрузки списка таблиц', error)
        } finally {
            setLoadingExtTables(false)
        }
    }

    const confirmAddTable = () => {
    if (!editor || !manualTableId || !manualViewId) return;
    
    editor.chain().focus().insertContent({
        type: 'mwsTable',
        attrs: { 
            tableId: manualTableId.trim(), 
            viewId: manualViewId.trim() 
        },
    }).run();
    
    // Сбрасываем и закрываем
    setIsTableModalOpen(false);
    setManualTableId('');
    setManualViewId('');
};

    const loadSummary = async () => {
        if (!pageMeta?.id) return
        setSummaryLoading(true)
        setErrorBanner('')
        try {
            const res = await axios.get(`/api/pages/${pageMeta.id}/summary`)
            const value = typeof res.data === 'string' ? res.data : res.data?.summary || 'Саммари пустое'
            setSummary(value)
        } catch (error) {
            setErrorBanner('Не удалось получить summary.')
        } finally {
            setSummaryLoading(false)
        }
    }

    const handleTitleChange = (event) => {
        const nextTitle = event.target.value
        setPageMeta((prev) => (prev ? { ...prev, title: nextTitle } : prev))
        setPages((prev) =>
            prev.map((page) => (page.id === pageMeta?.id ? { ...page, title: nextTitle } : page)),
        )
    }

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div>
                        <div className="sidebar-label">Wiki Demo</div>
                        <h1 className="sidebar-title">Страницы</h1>
                    </div>
                    <button className="primary-btn" onClick={createNewPage}>+ Новая</button>
                </div>

                <div className="sidebar-list">
                    {loadingPages ? (
                        <div className="sidebar-placeholder">Загрузка...</div>
                    ) : uniquePages.length === 0 ? (
                        <div className="sidebar-placeholder">Пока нет страниц</div>
                    ) : (
                        uniquePages.map((page) => (
                            <button
                                key={page.id}
                                className={`page-link ${page.id === selectedPageId ? 'active' : ''}`}
                                onClick={() => setSelectedPageId(page.id)}
                            >
                                <span className="page-link-title">{page.title || `Страница ${page.id}`}</span>
                                <span className="page-link-meta">v.{page.version}</span>
                            </button>
                        ))
                    )}
                </div>

                <div className="sidebar-footer">
                    <div>⌘/Ctrl + Enter — Publish</div>
                    <div>⌘/Ctrl + / — Slash menu</div>
                </div>
            </aside>

            <main className="workspace">
                {!selectedPageId ? (
                    <EmptyState onCreate={createNewPage} />
                ) : (
                    <>
                        <div className="topbar">
                            <div className="title-block">
                                <input
                                    className="page-title-input"
                                    value={pageMeta?.title || ''}
                                    onChange={handleTitleChange}
                                    placeholder="Название страницы"
                                />
                                <div className="meta-row">
                                    <span>ID: {pageMeta?.id ?? '—'}</span>
                                    <span>Версия: {pageMeta?.version ?? '—'}</span>
                                    <span style={{color: draftLoaded ? '#e67e22' : '#95a5a6'}}>
                                        {draftLoaded ? '● Черновик' : '○ Сохранено'}
                                    </span>
                                </div>
                            </div>

                            <div className="toolbar">
                                <button className="ghost-btn" onClick={openTableModal}>+ Таблица</button>
                                <button className="ghost-btn" onClick={loadSummary} disabled={summaryLoading}>
                                    {summaryLoading ? 'AI думает...' : '🤖 Саммари'}
                                </button>
                                <button className="primary-btn" onClick={publishPage}>Опубликовать</button>
                            </div>
                        </div>

                        {errorBanner && <div className="banner error">{errorBanner}</div>}
                        {summary && <div className="banner info">{summary}</div>}

                        <div className="status-row">
                            <span>{loadingPage ? 'Синхронизация...' : statusText}</span>
                        </div>

                        <div className="editor-card">
                            <EditorContent editor={editor} />
                        </div>
                        <div className="backlinks-section">
                <h3>Обратные ссылки</h3>
                {backlinks.length === 0 ? (
                    <p className="no-backlinks">На эту страницу пока никто не ссылается</p>
                ) : (
                    <div className="backlinks-grid">
                        {backlinks.map(link => (
                            <button 
                                key={link.id} 
                                className="backlink-item"
                                onClick={() => setSelectedPageId(link.id)}
                            >
                                <span className="backlink-title">{link.title || 'Без названия'}</span>
                                <span className="backlink-id">#{link.id}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
                        
                    </>
                )}
                {isTableModalOpen && (
    <div className="modal-overlay" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
        <div className="modal-content" style={{
            background: 'white', padding: '24px', borderRadius: '12px', 
            width: '350px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
        }}>
            <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Параметры таблицы</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                    <label style={{ fontSize: '12px', color: '#666' }}>Datasheet ID (dst...)</label>
                    <input 
                        type="text" 
                        placeholder="Введите ID таблицы"
                        className="page-title-input"
                        style={{ width: '100%', marginTop: '4px' }}
                        value={manualTableId}
                        onChange={(e) => setManualTableId(e.target.value)}
                    />
                </div>

                <div>
                    <label style={{ fontSize: '12px', color: '#666' }}>View ID (viw...)</label>
                    <input 
                        type="text" 
                        placeholder="Введите ID вида"
                        className="page-title-input"
                        style={{ width: '100%', marginTop: '4px' }}
                        value={manualViewId}
                        onChange={(e) => setManualViewId(e.target.value)}
                    />
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button 
                        className="primary-btn" 
                        style={{ flex: 1 }}
                        onClick={confirmAddTable}
                        disabled={!manualTableId.trim() || !manualViewId.trim()}
                    >
                        Добавить
                    </button>
                    <button 
                        className="ghost-btn" 
                        style={{ flex: 1 }}
                        onClick={() => setIsTableModalOpen(false)}
                    >
                        Отмена
                    </button>
                </div>
            </div>
        </div>
    </div>
)}
            </main>
        </div>
    )
}

export default App