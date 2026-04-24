import React, { useEffect, useMemo, useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import axios from 'axios'

function normalizeRows(payload) {
    if (!Array.isArray(payload)) {
        return []
    }

    return payload.map((item, index) => {
        const recordId = item.recordId || `row-${index}`
        const fields = item.fields || {}

        return {
            __recordId: recordId,
            ...fields,
        }
    })
}

function getColumns(rows) {
    if (!rows.length) {
        return []
    }

    return Object.keys(rows[0]).filter((key) => key !== '__recordId')
}

export default function MwsLiveTable(props) {
    const tableId = props.node?.attrs?.tableId || props.tableId
    const viewId = props.node?.attrs?.viewId || props.viewId

    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [savingCell, setSavingCell] = useState(null)
    const [error, setError] = useState('')

    const columns = useMemo(() => getColumns(rows), [rows])

    const loadRows = async () => {
        setLoading(true)
        setError('')

        try {
            const res = await axios.get(`/api/pages/external-tables/${tableId}/${viewId}`)
            setRows(normalizeRows(res.data))
        } catch (e) {
            console.error('Ошибка загрузки MWS таблицы', e)
            setError('Не удалось загрузить таблицу')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadRows()
    }, [tableId, viewId])

    const updateLocalCell = (recordId, key, value) => {
        setRows((prev) =>
            prev.map((row) =>
                row.__recordId === recordId
                    ? {
                        ...row,
                        [key]: value,
                    }
                    : row,
            ),
        )
    }

    const patchCell = async (recordId, field, value) => {
        const savingKey = `${recordId}:${field}`
        setSavingCell(savingKey)
        setError('')

        try {
            await axios.patch(`/api/pages/external-tables/${tableId}/records/${recordId}`, {
                fields: {
                    [field]: value,
                },
            })
        } catch (e) {
            console.error('Ошибка обновления ячейки', e)
            setError('Не удалось сохранить изменение')
            await loadRows()
        } finally {
            setSavingCell(null)
        }
    }

    return (
        <NodeViewWrapper className="mws-live-table-node">
            <div className="mws-table-shell" contentEditable={false}>
                <div className="mws-table-top">
                    <div>
                        <div className="mws-badge">MWS LIVE TABLE</div>
                        <div className="mws-caption">
                            tableId: <b>{tableId}</b> · viewId: <b>{viewId}</b>
                        </div>
                    </div>
                    <button className="ghost-btn small" onClick={loadRows}>
                        Обновить
                    </button>
                </div>

                {loading ? (
                    <div className="mws-table-placeholder">Загрузка таблицы...</div>
                ) : error ? (
                    <div className="mws-table-placeholder error">{error}</div>
                ) : rows.length === 0 ? (
                    <div className="mws-table-placeholder">Таблица пустая</div>
                ) : (
                    <div className="mws-table-scroll">
                        <table className="mws-table">
                            <thead>
                            <tr>
                                {columns.map((column) => (
                                    <th key={column}>{column}</th>
                                ))}
                            </tr>
                            </thead>
                            <tbody>
                            {rows.map((row) => (
                                <tr key={row.__recordId}>
                                    {columns.map((column) => {
                                        const rawValue = row[column]
                                        const value = Array.isArray(rawValue)
                                            ? rawValue.join(', ')
                                            : rawValue == null
                                                ? ''
                                                : String(rawValue)

                                        const cellKey = `${row.__recordId}:${column}`

                                        return (
                                            <td key={column}>
                                                <input
                                                    className={`mws-cell-input ${savingCell === cellKey ? 'saving' : ''}`}
                                                    defaultValue={value}
                                                    onChange={(event) =>
                                                        updateLocalCell(row.__recordId, column, event.target.value)
                                                    }
                                                    onBlur={(event) =>
                                                        patchCell(row.__recordId, column, event.target.value)
                                                    }
                                                />
                                            </td>
                                        )
                                    })}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </NodeViewWrapper>
    )
}