import { useRef } from "react";

function NoteForm({ titleInputRef, title, content, onTitleChange, onContentChange, onSubmit, onCancelEdit, editing, submitting, deleting }) {

    return (
        <form className="note-form" onSubmit={onSubmit}>
            <input
                ref={titleInputRef}
                type="text"
                className="form-input"
                placeholder="Note title"
                value={title}
                onChange={e => onTitleChange(e.target.value)}
                disabled={submitting || deleting}
            />
            <textarea
                className="form-textarea"
                placeholder="Note content"
                value={content}
                onChange={e => onContentChange(e.target.value)}
                disabled={submitting || deleting}
            />

            <div className="modal-actions">
                {editing && (
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={onCancelEdit}
                        disabled={submitting || deleting}
                    >
                        Cancel Edit
                    </button>
                )}
                <button type="submit" className="btn btn-primary btn-full" disabled={submitting || deleting}>
                    {editing ?
                        (submitting ? 'Updating Note...' : 'Update Note') :
                        (submitting ? 'Adding Note...' : 'Add Note')
                    }
                </button>
            </div>
        </form>
    )
}

export default NoteForm;