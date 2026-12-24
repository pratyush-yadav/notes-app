import express from "express";
import cors from "cors";
import "dotenv/config";
import pool from "./config/db.js";
import authMiddleware from "./middleware/authMiddleware.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import notesRouter from "./routes/notes.js";
import errorHandler from "./middleware/errorHandler.js";
import { sendError } from "./utils/response.js";

const app = express();


app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
    res.send("Notes API is running!");
});


// Health check
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        return res.status(200).json({
            status: "ok",
            database: "connected"
        });
    } catch (error) {
        console.error("Health check failed:", error.message);

        return res.status(503).json({
            status: "error",
            database: "unavailable"
        });
    }
});

app.use("/api/auth", authRouter);
app.use("/api/notes", authMiddleware, notesRouter);

// Handle unknown routes
app.use((req, res) => {
    return sendError(
        res,
        404,
        "ROUTE_NOT_FOUND",
        "The requested API endpoint does not exist"
    );
});

// Error-handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});