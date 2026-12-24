import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { setAuthCookie, clearAuthCookie } from "../utils/cookie.js";
import authMiddleware from "../middleware/authMiddleware.js";
import pool from "../config/db.js";
import { sendSuccess, sendError } from "../utils/response.js";

const router = express.Router();

// Register a new user
router.post("/register", async (req, res) => {
    const { name, email, password } = req.body || {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        return sendError(
            res,
            400,
            "INVALID_INPUT",
            "Name, email and password are required"
        );
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password.trim()) {
        return sendError(
            res,
            400,
            "INVALID_INPUT",
            "Name, email and password cannot be empty"
        );
    }

    if (password.length < 8) {
        return sendError(
            res,
            400,
            "WEAK_PASSWORD",
            "Password must be at least 8 characters long"
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    try {
        const result = await pool.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, theme`,
            [cleanName, cleanEmail, hashedPassword]
        );

        const user = result.rows[0];

        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        setAuthCookie(res, token);

        return sendSuccess(
            res,
            201,
            "User registered successfully",
            { user }
        );

    } catch (error) {
        if (error.code === "23505") {
            return sendError(
                res,
                409,
                "EMAIL_ALREADY_EXISTS",
                "An account with this email already exists"
            );
        }

        throw error;
    }
});

// Login an existing user
router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
    ) {
        return sendError(
            res,
            400,
            "INVALID_INPUT",
            "Email and password are required"
        );
    }

    const cleanEmail = email.trim().toLowerCase();

    const result = await pool.query(
        "SELECT id, name, email, password, theme FROM users WHERE email = $1",
        [cleanEmail]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password"
        );
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        return sendError(
            res,
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password"
        );
    }

    const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

    setAuthCookie(res, token);

    return sendSuccess(
        res,
        200,
        "Login successful",
        {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                theme: user.theme
            }
        }
    );
});

router.post("/logout", (req, res) => {
    clearAuthCookie(res);

    return sendSuccess(
        res,
        200,
        "Logged out successfully"
    );
});

router.get("/me", authMiddleware, async (req, res) => {
    const userId = req.user.userId;

    const result = await pool.query(
        `SELECT id, name, email, theme
         FROM users
         WHERE id = $1`,
        [userId]
    );

    if (result.rows.length === 0) {
        clearAuthCookie(res);

        return sendError(
            res,
            401,
            "USER_NOT_FOUND",
            "User account no longer exists"
        );
    }

    return sendSuccess(
        res,
        200,
        "User fetched successfully",
        { user: result.rows[0] }
    );
});

// Update user's theme preference
router.patch("/theme", authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    const { theme } = req.body;

    if (!["light", "dark"].includes(theme)) {
        return sendError(
            res,
            400,
            "INVALID_THEME",
            "Theme must be either light or dark"
        );
    }

    const result = await pool.query(
        `UPDATE users
         SET theme = $1
         WHERE id = $2
         RETURNING theme`,
        [theme, userId]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            404,
            "USER_NOT_FOUND",
            "User not found"
        );
    }

    return sendSuccess(
        res,
        200,
        "Theme preference updated successfully",
        { theme: result.rows[0].theme }
    );
});



router.patch("/change-password", authMiddleware, async (req, res) => {
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return sendError(
            res,
            400,
            "MISSING_FIELDS",
            "Current password and new password are required"
        );
    }

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
        return sendError(
            res,
            400,
            "INVALID_INPUT",
            "Passwords must be strings"
        );
    }

    if (newPassword.length < 8) {
        return sendError(
            res,
            400,
            "WEAK_PASSWORD",
            "New password must be at least 8 characters long"
        );
    }

    const result = await pool.query(
        "SELECT password FROM users WHERE id = $1",
        [userId]
    );

    if (result.rows.length === 0) {
        return sendError(res, 404, "USER_NOT_FOUND", "User not found");
    }

    const isPasswordValid = await bcrypt.compare(
        currentPassword,
        result.rows[0].password
    );

    if (!isPasswordValid) {
        return sendError(
            res,
            401,
            "INCORRECT_PASSWORD",
            "Current password is incorrect"
        );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await pool.query(
        "UPDATE users SET password = $1 WHERE id = $2",
        [hashedPassword, userId]
    );

    return sendSuccess(res, 200, "Password changed successfully");
});


router.delete("/account", authMiddleware, async (req, res) => {
    const userId = req.user.userId;

    await pool.query(
        "DELETE FROM users WHERE id = $1",
        [userId]
    );

    clearAuthCookie(res);

    return sendSuccess(res, 200, "Account deleted successfully");
});


export default router;