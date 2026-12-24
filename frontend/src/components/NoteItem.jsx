import { useRef, useState, useEffect } from 'react';

function NoteItem({ note, onEdit, onDelete, deleting, onTogglePin }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const deleteButtonRef = useRef(null);
    const noteMenuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;

        function handleClickOutside(event) {
            if (
                noteMenuRef.current &&
                !noteMenuRef.current.contains(event.target)
            ) {
                setMenuOpen(false);
            }
        }

        function handleScroll() {
            setMenuOpen(false);
        }

        document.addEventListener('pointerdown', handleClickOutside);
        window.addEventListener('scroll', handleScroll, true);

        return () => {
            document.removeEventListener('pointerdown', handleClickOutside);
            window.removeEventListener('scroll', handleScroll, true);
        };
    }, [menuOpen]);

    const formatDate = (date) => {
        const updatedDate = new Date(date);
        const now = new Date();

        const isToday =
            updatedDate.getDate() === now.getDate() &&
            updatedDate.getMonth() === now.getMonth() &&
            updatedDate.getFullYear() === now.getFullYear();

        if (isToday) {
            return updatedDate.toLocaleTimeString('en-IN', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        }

        const options = {
            day: 'numeric',
            month: 'long',
        };

        if (updatedDate.getFullYear() !== now.getFullYear()) {
            options.year = 'numeric';
        }

        return updatedDate.toLocaleDateString('en-IN', options);
    };

    const handleCardKeyDown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onEdit(note);
        }
    };

    return (
        <article className={`note-card ${note.pinned ? 'pinned' : ''}`}>

            {note.pinned && (
                <span className="pinned-indicator">📌</span>
            )}

            <div
                className="note-card-content"
                role="button"
                tabIndex={0}
                onClick={() => onEdit(note)}
                onKeyDown={handleCardKeyDown}
                aria-label={`Edit note: ${note.title}`}
            >
                <h3 className="note-title">
                    {note.title}
                </h3>
                <p>{note.content}</p>
                <div className="note-meta">
                    {formatDate(note.updated_at || note.created_at)}
                </div>
            </div>

            <div className="note-menu" ref={noteMenuRef}>
                <button
                    type="button"
                    className="note-menu-trigger"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label="Note options"
                    aria-expanded={menuOpen}
                    title="More options"
                >
                    ⋮
                </button>

                {menuOpen && (
                    <div className="note-menu-dropdown">
                        <button
                            type="button"
                            className="note-menu-item"
                            onClick={() => {
                                setMenuOpen(false);
                                onTogglePin(note.id);
                            }}
                        >
                            {note.pinned ? 'Unpin' : 'Pin'}
                        </button>

                        <button
                            ref={deleteButtonRef}
                            type="button"
                            className="note-menu-item delete-item"
                            onClick={() => {
                                setMenuOpen(false);
                                onDelete(note, deleteButtonRef);
                            }}
                            disabled={deleting}
                        >
                            {deleting ? 'Deleting...' : 'Delete'}
                        </button>
                    </div>
                )}
            </div>

        </article>
    );
}

export default NoteItem;