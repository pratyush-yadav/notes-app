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

// test db connection
app.get("/api/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({
            message: "Database connection successful!",
            time: result.rows[0].now
        });
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).json({ message: "Database connection failed!" });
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

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});