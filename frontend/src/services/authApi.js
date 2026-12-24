const API_URL = `${import.meta.env.VITE_API_URL}/auth`;

// Handle API responses
const handleResponse = async (response) => {
    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error?.message || "Something went wrong"
        );
    }

    return result.data;
};

// Register a new user
export const registerUser = async (userData) => {
    const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(userData)
    });

    return handleResponse(response);
};

// Login an existing user
export const loginUser = async (credentials) => {
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(credentials)
    });

    return handleResponse(response);
};

// clears authentication token from cookies and logs out the user
export const logoutUser = async () => {
    const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include"
    });

    return handleResponse(response);
};

// restores session from cookies and returns the current user data
export const getCurrentUser = async () => {
    const response = await fetch(`${API_URL}/me`, {
        method: "GET",
        credentials: "include"
    });

    // No active session is an expected outcome.
    if (response.status === 401) {
        return null;
    }
    
    return handleResponse(response);
};

export const updateUserTheme = async (theme) => {
    const response = await fetch(`${API_URL}/theme`, {
        method: "PATCH",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ theme })
    });

    return handleResponse(response);
};

export const changePassword = async (passwordData) => {
    const response = await fetch(`${API_URL}/change-password`, {
        method: "PATCH",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(passwordData)
    });

    return handleResponse(response);
};

export const deleteAccount = async () => {
    const response = await fetch(`${API_URL}/account`, {
        method: "DELETE",
        credentials: "include"
    });

    return handleResponse(response);
};
