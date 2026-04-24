    import React, { forwardRef, useImperativeHandle, useState } from 'react'

    const CommandsList = forwardRef((props, ref) => {
        const [selectedIndex, setSelectedIndex] = useState(0)
        const items = props.items || []

        const selectItem = (index) => {
            const item = items[index]
            if (item) {
                props.command(item)
            }
        }

        useImperativeHandle(ref, () => ({
            onKeyDown: ({ event }) => {
                if (!items.length) {
                    return false
                }

                if (event.key === 'ArrowUp') {
                    setSelectedIndex((prev) => (prev + items.length - 1) % items.length)
                    return true
                }

                if (event.key === 'ArrowDown') {
                    setSelectedIndex((prev) => (prev + 1) % items.length)
                    return true
                }

                if (event.key === 'Enter') {
                    selectItem(selectedIndex)
                    return true
                }

                return false
            },
        }))

        if (!items.length) {
            return <div className="slash-menu">Ничего не найдено</div>
        }

        return (
            <div className="slash-menu">
                {items.map((item, index) => (
                    <button
                        key={`${item.title}-${index}`}
                        className={`slash-menu-item ${selectedIndex === index ? 'active' : ''}`}
                        onClick={() => selectItem(index)}
                    >
                        <div className="slash-menu-title">{item.title}</div>
                        {item.description ? <div className="slash-menu-desc">{item.description}</div> : null}
                    </button>
                ))}
            </div>
        )
    })

    CommandsList.displayName = 'CommandsList'

    export default CommandsList