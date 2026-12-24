
import { useEffect, useRef } from "react";

function Modal({
    title,
    children,
    onClose,
    closeOnBackdrop = true,
    closeOnEscape = true,
    showCloseButton = true,
    initialFocusRef,
    restoreFocusRef,
    restoreFocus = true,
    size = "medium"
}) {
    const modalRef = useRef(null);

    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const previousActiveElement = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const focusTarget =
            initialFocusRef?.current || modalRef.current;

        focusTarget?.focus();

        const handleKeyDown = (e) => {
            if (e.key === "Escape" && closeOnEscape) {
                e.preventDefault();
                onCloseRef.current();
                return;
            }

            if (e.key !== "Tab") return;

            const focusableElements = modalRef.current?.querySelectorAll(
                'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
            );

            if (!focusableElements?.length) {
                e.preventDefault();
                modalRef.current?.focus();
                return;
            }

            const first = focusableElements[0];
            const last = focusableElements[focusableElements.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;

            if (restoreFocus) {
                if (restoreFocusRef?.current) {
                    restoreFocusRef.current.focus();
                } else {
                    previousActiveElement?.focus();
                }
            }
        };
    }, [closeOnEscape, initialFocusRef, restoreFocusRef, restoreFocus]);

    const handleBackdropClick = (e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className="modal-overlay"
            onMouseDown={handleBackdropClick}
        >
            <div
                className={`modal-card modal-${size}`}
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                tabIndex={-1}
            >
                <div className="modal-header">
                    {title && <h2 id="modal-title">{title}</h2>}

                    {showCloseButton && (
                        <button
                            type="button"
                            className="modal-close"
                            onClick={onClose}
                            aria-label="Close modal"
                        >
                            ×
                        </button>
                    )}
                </div>

                <div className="modal-body">
                    {children}
                </div>
            </div>
        </div>
    );
}

export default Modal;
