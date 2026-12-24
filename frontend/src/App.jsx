import { useState, useEffect, useRef, useCallback } from 'react'
import { getCurrentUser, logoutUser, updateUserTheme, deleteAccount } from './services/authApi.js'
import { getNotes, createNote, updateNote, deleteNote, togglePinNote } from './services/notesApi.js'
import Login from './components/Login.jsx';
import Register from './components/Register.jsx';
import Modal from "./components/modals/Modal";
import ChangePassword from "./components/ChangePassword";
import NoteItem from './components/NoteItem.jsx'
import NoteForm from './components/NoteForm.jsx'
import './App.css'

// cross-tab notification helper
const notifyNotesChanged = () => {
  localStorage.setItem("notesUpdated", Date.now().toString());
};

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authScreen, setAuthScreen] = useState("login");
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [notes, setNotes] = useState([]);
  const [status, setStatus] = useState('loading');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [showCreateNote, setShowCreateNote] = useState(false);

  const [deletingNoteIds, setDeletingNoteIds] = useState([]);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleteTriggerRef, setDeleteTriggerRef] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('updated_at-desc');

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [messageVisible, setMessageVisible] = useState(false);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);

  const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);

  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  // request tracking
  const authRequestIdRef = useRef(0);
  const notesRequestIdRef = useRef(0);
  const authGenerationRef = useRef(0);

  // focus management
  const cancelButtonRef = useRef(null);
  const notesHeadingRef = useRef(null);
  const deletionConfirmedRef = useRef(false);
  const profileTriggerRef = useRef(null);
  const cancelDeleteAccountRef = useRef(null);
  const noteTitleRef = useRef(null);
  const profileMenuRef = useRef(null);
  const sortMenuRef = useRef(null);


  // Core helpers
  const resetUserWorkspace = useCallback(() => {
    setNotes([]);
    setTitle('');
    setContent('');
    setEditingNoteId(null);
    setSubmitting(false);

    setSearchQuery('');
    setDeletingNoteIds([]);
    setNoteToDelete(null);
    setDeleteTriggerRef(null);

    setShowCreateNote(false);
    setShowChangePassword(false);
    setShowDeleteAccount(false);
    setProfileMenuOpen(false);

    setMessage('');
    setMessageType('');
  }, []);

  const restoreSession = useCallback(async () => {
    const requestId = ++authRequestIdRef.current;

    try {
      const data = await getCurrentUser();

      if (requestId !== authRequestIdRef.current) return;

      if (data) {
        setUser(data.user);
        setTheme(data.user.theme);
      } else {
        // Session is invalid (401)
        ++authGenerationRef.current;
        ++notesRequestIdRef.current;

        setUser(null);
        setNotes([]);
        setStatus("loading");

        localStorage.removeItem("authSessionHint");
      }

    } catch (error) {
      if (requestId !== authRequestIdRef.current) return;

      // Server/network error: preserve session hint
      console.error("Failed to restore session:", error);
      setStatus("error");
    }

    return requestId === authRequestIdRef.current;
  }, []);

  const fetchNotes = useCallback(async () => {
    const requestId = ++notesRequestIdRef.current;

    setStatus('loading');

    try {
      const data = await getNotes();

      if (requestId !== notesRequestIdRef.current) return;

      setNotes(data);
      setStatus('success');

    } catch (error) {
      if (requestId !== notesRequestIdRef.current) return;

      console.error('Error fetching notes:', error);
      setStatus('error');
    }
  }, []);

  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
  };


  // Effects
  // startup authentication check
  useEffect(() => {
    const checkAuth = async () => {
      const hasSession = localStorage.getItem("authSessionHint");

      if (!hasSession) {
        setAuthLoading(false);
        return;
      }

      const isCurrentRequest = await restoreSession();

      if (isCurrentRequest) {
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, [restoreSession]);

  // cross-tab - Synchronize authentication across tabs
  useEffect(() => {
    const handleStorageChange = async (event) => {
      if (event.key !== "authSessionHint") return;

      // Invalidate requests from the previous authentication state
      ++authGenerationRef.current;
      ++authRequestIdRef.current;
      ++notesRequestIdRef.current;

      // Another tab logged out or deleted its account
      if (event.newValue === null) {
        setUser(null);
        resetUserWorkspace();
        setStatus("loading");
        return;
      }

      // Another tab logged in or registered
      setUser(null);
      resetUserWorkspace();
      setStatus("loading");

      const isCurrentRequest = await restoreSession();

      if (isCurrentRequest) {
        setAuthLoading(false);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [resetUserWorkspace, restoreSession]);

  // Fetch notes when user is authenticated
  useEffect(() => {
    if (user) {
      fetchNotes();
    }
  }, [user, fetchNotes]);

  // cross-tab - Synchronize notes across tabs
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === "notesUpdated" && user) {
        fetchNotes();
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [user, fetchNotes]);

  // Sync theme to document and localStorage
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // reflect theme changes in other tabs
  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === "theme" && event.newValue) {
        setTheme(event.newValue);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Auto-hide messages after 5 seconds
  useEffect(() => {
    if (!message) return;

    setMessageVisible(true);

    const fadeTimer = setTimeout(() => {
      setMessageVisible(false);
    }, 4500);

    const removeTimer = setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 5000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [message]);

  // Restore focus after closing delete note dialog
  useEffect(() => {
    if (noteToDelete !== null) return;

    if (deletionConfirmedRef.current) {
      notesHeadingRef.current?.focus();
      deletionConfirmedRef.current = false;
    } else {
      deleteTriggerRef?.current?.focus();
      setDeleteTriggerRef(null);
    }
  }, [noteToDelete, deleteTriggerRef]);


  // close profile menu when interacted outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    }

    function handleScroll() {
      setProfileMenuOpen(false);
    }

    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  // Close the dropdown when clicking outside
  useEffect(() => {
    if (!sortMenuOpen) return;

    const handleClickOutside = (e) => {
      if (!sortMenuRef.current?.contains(e.target)) {
        setSortMenuOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setSortMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [sortMenuOpen]);


  // Auth & account handlers
  const handleAuthSuccess = (authenticatedUser) => {
    ++authGenerationRef.current;
    setUser(authenticatedUser);
    setTheme(authenticatedUser.theme);
    localStorage.setItem("authSessionHint", Date.now().toString());
  };

  const handleLogout = async () => {
    setLogoutLoading(true);

    try {
      await logoutUser();

      // Invalidate any pending requests
      ++authGenerationRef.current;
      ++authRequestIdRef.current;
      ++notesRequestIdRef.current;

      localStorage.removeItem("authSessionHint");

      setUser(null);
      resetUserWorkspace();
      setAuthScreen("login");

    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLogoutLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteAccountLoading(true);

    try {
      await deleteAccount();

      // Invalidate pending requests
      ++authGenerationRef.current;
      ++authRequestIdRef.current;
      ++notesRequestIdRef.current;

      localStorage.removeItem("authSessionHint");

      setUser(null);
      resetUserWorkspace();

      showMessage("Account deleted successfully", "success");

    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setDeleteAccountLoading(false);
    }
  };


  // Theme handler
  const handleToggleTheme = async () => {
    const newTheme = theme === "light" ? "dark" : "light";

    setTheme(newTheme);

    if (user) {
      try {
        await updateUserTheme(newTheme);
      } catch (error) {
        console.error("Failed to save theme preference:", error);
      }
    }
  };


  // Note handlers
  const openCreateNote = () => {
    setEditingNoteId(null);
    setTitle('');
    setContent('');
    setShowCreateNote(true);
  };

  const cancelEdit = () => {
    setShowCreateNote(false);
    setEditingNoteId(null);
    setTitle('');
    setContent('');
    setMessage('');
    setMessageType('');
  };

  const handleEdit = (note) => {
    setMessage('');
    setMessageType('');
    setEditingNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setShowCreateNote(true);
  };

  const handleNoteSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setMessageType('');

    if (!title.trim() || !content.trim()) {
      showMessage('Please fill in both title and content.', 'error');
      return;
    }

    setSubmitting(true);

    const noteId = editingNoteId;
    const isEditing = noteId !== null;
    const requestGeneration = authGenerationRef.current;

    try {
      let savedNote;

      if (isEditing) {
        savedNote = await updateNote(noteId, { title, content });
      } else {
        savedNote = await createNote({ title, content });
      }

      if (requestGeneration !== authGenerationRef.current) return;

      if (isEditing) {
        setNotes(prevNotes =>
          prevNotes.map(note =>
            note.id === noteId ? savedNote : note
          )
        );
      } else {
        setNotes(prevNotes => [savedNote, ...prevNotes]);
      }

      setShowCreateNote(false);
      setEditingNoteId(null);
      setTitle('');
      setContent('');

      showMessage(
        isEditing ? 'Note updated successfully.' : 'Note created successfully.',
        'success'
      );

      notifyNotesChanged();

    } catch (error) {
      if (requestGeneration !== authGenerationRef.current) return;

      console.error(
        isEditing ? 'Error updating note:' : 'Error adding note:',
        error
      );

      showMessage(
        isEditing
          ? 'Failed to update note. Please try again.'
          : 'Failed to add note. Please try again.',
        'error'
      );

    } finally {
      if (requestGeneration === authGenerationRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleTogglePin = async (id) => {

    const requestGeneration = authGenerationRef.current;

    try {
      const updatedNote = await togglePinNote(id);

      if (requestGeneration !== authGenerationRef.current) return;

      setNotes((prevNotes) =>
        prevNotes.map((note) =>
          note.id === id ? updatedNote : note
        )
      );
      notifyNotesChanged();
    } catch (error) {
      if (requestGeneration !== authGenerationRef.current) return;
      console.error("Failed to toggle pin:", error);
    }
  };

  const handleDelete = (note, deleteButtonRef) => {
    if (deletingNoteIds.includes(note.id)) return; // Prevent multiple delete requests for the same note
    setNoteToDelete(note);
    setDeleteTriggerRef(deleteButtonRef);
  };

  const confirmDelete = async () => {
    if (!noteToDelete) return;

    deletionConfirmedRef.current = true;

    setMessage('');
    setMessageType('');

    const id = noteToDelete.id;

    setNoteToDelete(null);
    notesHeadingRef.current?.focus();
    setDeletingNoteIds(prev => [...prev, id]);

    const requestGeneration = authGenerationRef.current;

    try {
      await deleteNote(id);

      if (requestGeneration !== authGenerationRef.current) return;

      // Reset edit form if the deleted note was being edited
      if (editingNoteId === id) {
        setEditingNoteId(null);
        setTitle('');
        setContent('');
      }

      setNotes(prevNotes => prevNotes.filter(note => note.id !== id));
      showMessage('Note deleted successfully.', 'success');
      notifyNotesChanged();

    } catch (error) {
      if (requestGeneration !== authGenerationRef.current) return;
      console.error('Error deleting note:', error);
      showMessage('Failed to delete note. Please try again.', 'error');
    } finally {
      if (requestGeneration === authGenerationRef.current) {
        setDeletingNoteIds(prev => prev.filter(noteId => noteId !== id));
      }
    }
  };

  const closeDeleteDialog = () => {
    deletionConfirmedRef.current = false;
    setNoteToDelete(null);
  };


  // Derived data
  const filteredNotes = notes
    .filter(note => {

      const query = searchQuery.trim().toLowerCase();

      if (!query) return true;

      return (
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      // Always show pinned notes first
      if (a.pinned !== b.pinned) {
        return Number(b.pinned) - Number(a.pinned);
      }

      switch (sortBy) {
        case 'updated_at-asc':
          return new Date(a.updated_at) - new Date(b.updated_at);

        case 'title-asc':
          return a.title.localeCompare(b.title);

        case 'title-desc':
          return b.title.localeCompare(a.title);

        case 'updated_at-desc':
        default:
          return new Date(b.updated_at) - new Date(a.updated_at);
      }
    });

  const isEditingNoteBeingDeleted =
    editingNoteId !== null &&
    (noteToDelete?.id === editingNoteId ||
      deletingNoteIds.includes(editingNoteId));





  if (authLoading) {
    return <p>Checking authentication...</p>;
  }

  if (!user) {
    return (
      <div className="landing-page">
        <header className="landing-header">
          <div className="header-brand">
            <img src="/notes-logo.png" alt="My Notes logo" />
            <h1>My Notes</h1>
          </div>

          <button
            className="btn-theme"
            onClick={handleToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>
        </header>

        <main className="landing-content">
          <section className="landing-hero">
            <span className="hero-label">YOUR PERSONAL NOTE SPACE</span>

            <h2>
              Your thoughts,
              <span> organized.</span>
            </h2>

            <p>
              A simple space to capture ideas, manage notes,
              and keep everything that matters in one place.
            </p>

            <div className="landing-features">
              <div className="landing-feature">
                <span>✓</span>
                <span>Quick and effortless note-taking</span>
              </div>

              <div className="landing-feature">
                <span>✓</span>
                <span>Your notes, protected by your account</span>
              </div>

              <div className="landing-feature">
                <span>✓</span>
                <span>Pin and organize important notes</span>
              </div>
            </div>
          </section>

          <section className="landing-auth">
            {message && (
              <div className={`app-message ${messageType} visible`}>
                {message}
              </div>
            )}

            {authScreen === "login" ? (
              <Login
                onLogin={handleAuthSuccess}
                onSwitchToRegister={() => setAuthScreen("register")}
              />
            ) : (
              <Register
                onRegister={handleAuthSuccess}
                onSwitchToLogin={() => setAuthScreen("login")}
              />
            )}
          </section>
        </main>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} My Notes · Your thoughts, organized.</span>
        </footer>

      </div>
    );
  }


  return (
    <div className="app">

      <header className="app-header">
        <div className="header-brand">
          <img src="/notes-logo.png" alt="My Notes logo" />
          <h1>My Notes</h1>
        </div>

        <div className="header-actions">

          <div className="profile-menu" ref={profileMenuRef}>
            <button
              ref={profileTriggerRef}
              className="profile-trigger"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-label="Open profile menu"
            >
              <div className="profile-avatar">
                {user.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            </button>

            {profileMenuOpen && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-info">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>

                <div className="profile-dropdown-divider" />

                <button
                  className="dropdown-item"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleToggleTheme();
                  }}
                >
                  {theme === "light" ? "Switch to Dark Theme" : "Switch to Light Theme"}
                </button>

                <button
                  className="dropdown-item"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setShowChangePassword(true);
                  }}
                >
                  Change Password
                </button>

                <button
                  className="dropdown-item"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setShowDeleteAccount(true);
                  }}
                >
                  Delete Account
                </button>

                <div className="profile-dropdown-divider" />

                <button
                  className="dropdown-item logout-item"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleLogout();
                  }}
                  disabled={logoutLoading}
                >
                  {logoutLoading ? "Logging out..." : "Logout"}
                </button>
              </div>
            )}
          </div>

        </div>
      </header>


      {message && (
        <div className={`app-message ${messageType} ${messageVisible ? 'visible' : ''}`}>
          {message}
          <button
            type="button"
            onClick={() => {
              setMessage('');
              setMessageType('');
            }}
            aria-label="Close message"
          >
            ×
          </button>
        </div>
      )}

      <main className="notes-layout">

        <section className="notes-section">


          <div className="notes-toolbar">
            <div className="search-container">
              <input
                type="text"
                className="search-input"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />

              {searchQuery && (
                <button
                  type="button"
                  className="clear-search"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="sort-control" ref={sortMenuRef}>
              <button
                type="button"
                className="sort-button"
                onClick={() => setSortMenuOpen(prev => !prev)}
                aria-label="Sort notes"
                aria-expanded={sortMenuOpen}
                title="Sort notes"
              >
                ⇅
              </button>

              {sortMenuOpen && (
                <div className="sort-dropdown">
                  {[
                    { value: 'updated_at-desc', label: 'Recently Updated' },
                    { value: 'updated_at-asc', label: 'Oldest Updated' },
                    { value: 'title-asc', label: 'Title (A–Z)' },
                    { value: 'title-desc', label: 'Title (Z–A)' }
                  ].map(option => (
                    <button
                      type="button"
                      key={option.value}
                      className={`sort-option ${sortBy === option.value ? 'active' : ''}`}
                      onClick={() => {
                        setSortBy(option.value);
                        setSortMenuOpen(false);
                      }}
                    >
                      {option.label}
                      {sortBy === option.value && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {status === 'loading' ? (
            <p>Loading notes...</p>
          ) : status === 'error' ? (
            <>
              <p>Error fetching notes.</p>
              <button onClick={() => {
                setMessage('');
                setMessageType('');
                fetchNotes()
              }}>Retry</button>
            </>
          ) : searchQuery.length !== 0 && filteredNotes.length === 0 ? (
            <p className="empty-message">
              No matching notes found.
            </p>
          ) : (

            <div className="notes-grid">
              <button
                className="create-note-card"
                onClick={openCreateNote}
              >
                <span>+</span>
                <span>Create Note</span>
              </button>

              {filteredNotes.map(note => (
                <NoteItem key={note.id}
                  note={note}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  deleting={deletingNoteIds.includes(note.id)}
                  onTogglePin={handleTogglePin}
                />
              ))}
            </div>
          )}
        </section>


        {showCreateNote && (
          <Modal
            title={editingNoteId !== null ? 'Edit Note' : 'Create a Note'}
            onClose={cancelEdit}
            initialFocusRef={noteTitleRef}
            size="medium"
          >
            <NoteForm
              titleInputRef={noteTitleRef}
              title={title}
              content={content}
              onTitleChange={setTitle}
              onContentChange={setContent}
              onSubmit={handleNoteSubmit}
              onCancelEdit={cancelEdit}
              editing={editingNoteId !== null}
              submitting={submitting}
              deleting={isEditingNoteBeingDeleted}
            />
          </Modal>
        )}


        {noteToDelete && (
          <Modal
            title="Delete Note?"
            onClose={closeDeleteDialog}
            initialFocusRef={cancelButtonRef}
            restoreFocus={false}
            size="small"
          >
            <p>
              Are you sure you want to delete
              <strong> "{noteToDelete.title}"</strong>?
              This action cannot be undone.
            </p>

            <div className="modal-actions">
              <button
                ref={cancelButtonRef}
                className="btn btn-secondary"
                onClick={closeDeleteDialog}
                disabled={deletingNoteIds.includes(noteToDelete.id)}
              >
                Cancel
              </button>

              <button
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deletingNoteIds.includes(noteToDelete.id)}
              >
                {deletingNoteIds.includes(noteToDelete.id)
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </Modal>
        )}


        {showChangePassword && (
          <ChangePassword
            onClose={() => setShowChangePassword(false)}
            restoreFocusRef={profileTriggerRef}
          />
        )}


        {showDeleteAccount && (
          <Modal
            title="Delete Account?"
            onClose={() => setShowDeleteAccount(false)}
            initialFocusRef={cancelDeleteAccountRef}
            restoreFocusRef={profileTriggerRef}
            size="small"
          >
            <p>
              Are you sure you want to delete your account?
              This will <strong>permanently delete</strong> all your notes and account data.
              This action cannot be undone.
            </p>

            <div className="modal-actions">
              <button
                ref={cancelDeleteAccountRef}
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowDeleteAccount(false)}
                disabled={deleteAccountLoading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteAccount}
                disabled={deleteAccountLoading}
              >
                {deleteAccountLoading ? "Deleting..." : "Delete Account"}
              </button>
            </div>
          </Modal>
        )}

      </main>

      <footer className="app-footer">
        <span>© {new Date().getFullYear()} My Notes · Your thoughts, organized.</span>
      </footer>

    </div >
  )
}

export default App
