import express from "express";
import pool from "../config/db.js";
import { sendSuccess, sendError } from "../utils/response.js";

const router = express.Router();

// GET all notes
router.get("/", async (req, res) => {
    const userId = req.user.userId;

    const result = await pool.query(
        `SELECT *
         FROM notes
         WHERE user_id = $1
         ORDER BY pinned DESC, updated_at DESC`,
        [userId]
    );

    return sendSuccess(
        res,
        200,
        "Notes fetched successfully",
        result.rows
    );
});

// GET a note by ID
router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.user.userId;

    if (!Number(req.params.id) || isNaN(id) || id <= 0 || !Number.isInteger(id)) {
        return sendError(
            res,
            400,
            "INVALID_NOTE_ID",
            "A valid note ID is required"
        );
    }

    const result = await pool.query(
        "SELECT * FROM notes WHERE id = $1 AND user_id = $2",
        [id, userId]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            404,
            "NOTE_NOT_FOUND",
            "Note not found"
        );
    }

    return sendSuccess(
        res,
        200,
        "Note fetched successfully",
        result.rows[0]
    );
});

// POST: create a new note
router.post("/", async (req, res) => {
    const userId = req.user.userId;

    if (!req.body || Object.keys(req.body).length === 0) {
        return sendError(
            res,
            400,
            "EMPTY_REQUEST_BODY",
            "Request body is missing"
        );
    }

    let { title, content } = req.body || {};

    // Validate types before calling trim()
    if (typeof title !== "string" || typeof content !== "string") {
        return sendError(
            res,
            400,
            "INVALID_INPUT",
            "Title and content must be strings"
        );
    }

    title = title?.trim();
    content = content?.trim();

    if (typeof title !== "string" || title === "") {
        return sendError(
            res,
            400,
            "INVALID_TITLE",
            "Title is required"
        );
    }

    if (typeof content !== "string" || content === "") {
        return sendError(
            res,
            400,
            "INVALID_CONTENT",
            "Content is required"
        );
    }

    const result = await pool.query(
        "INSERT INTO notes (title, content, user_id) VALUES ($1, $2, $3) RETURNING *",
        [title, content, userId]
    );

    return sendSuccess(
        res,
        201,
        "Note created successfully",
        result.rows[0]
    );
});

// Put: update a note by ID
router.put("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.user.userId;

    // Validate ID
    if (!Number.isInteger(id) || id <= 0) {
        return sendError(
            res,
            400,
            "INVALID_NOTE_ID",
            "A valid note ID is required"
        );
    }

    // Validate request body
    if (!req.body || Object.keys(req.body).length === 0) {
        return sendError(
            res,
            400,
            "EMPTY_REQUEST_BODY",
            "Request body is missing"
        );
    }

    let { title, content } = req.body;
    title = title?.trim();
    content = content?.trim();

    // Validate title
    if (typeof title !== "string" || title === "") {
        return sendError(
            res,
            400,
            "INVALID_TITLE",
            "Title is required"
        );
    }

    // Validate content
    if (typeof content !== "string" || content === "") {
        return sendError(
            res,
            400,
            "INVALID_CONTENT",
            "Content is required"
        );
    }

    const result = await pool.query(
        `UPDATE notes
         SET title = $1,
             content = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND user_id = $4
         RETURNING *`,
        [title, content, id, userId]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            404,
            "NOTE_NOT_FOUND",
            "Note not found"
        );
    }

    return sendSuccess(
        res,
        200,
        "Note updated successfully",
        result.rows[0]
    );
});

// pin/unpin note by id
router.patch("/:id/pin", async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.user.userId;

    if (!Number.isInteger(id) || id <= 0) {
        return sendError(
            res,
            400,
            "INVALID_NOTE_ID",
            "Note ID must be a positive integer"
        );
    }

    const result = await pool.query(
        `UPDATE notes
         SET pinned = NOT pinned
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [id, userId]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            404,
            "NOTE_NOT_FOUND",
            "Note not found"
        );
    }

    return sendSuccess(
        res,
        200,
        result.rows[0].pinned
            ? "Note pinned successfully"
            : "Note unpinned successfully",
        result.rows[0]
    );
});


// Delete: Delete a note by ID
router.delete("/:id", async (req, res) => {
    const id = Number(req.params.id);
    const userId = req.user.userId;


    // Validate ID
    if (!Number.isInteger(id) || id <= 0) {
        return sendError(
            res,
            400,
            "INVALID_NOTE_ID",
            "A valid note ID is required"
        );
    }

    const result = await pool.query(
        "DELETE FROM notes WHERE id = $1 AND user_id = $2 RETURNING *",
        [id, userId]
    );

    if (result.rows.length === 0) {
        return sendError(
            res,
            404,
            "NOTE_NOT_FOUND",
            "Note not found"
        );
    }

    return sendSuccess(
        res,
        200,
        "Note deleted successfully",
        result.rows[0]
    );
});

export default router;