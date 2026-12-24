const API_URL = `${import.meta.env.VITE_API_URL}/notes`;

const handleResponse = async (response) => {
    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.message || "Something went wrong"
        );
    }

    return result.data;
};

export const getNotes = async () => {
    const response = await fetch(API_URL, {
        credentials: "include",
    });
    return handleResponse(response);
};

export const createNote = async (note) => {
    const response = await fetch(API_URL, {
        method: 'POST',
        credentials: "include",
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(note),
    });
    return handleResponse(response);
};

export const updateNote = async (id, note) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        credentials: "include",
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(note),
    });
    return handleResponse(response);
};

export const togglePinNote = async (id) => {
    const response = await fetch(`${API_URL}/${id}/pin`, {
        method: "PATCH",
        credentials: "include"
    });

    return handleResponse(response);
};

export const deleteNote = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        credentials: "include",
    });
    return handleResponse(response);
};