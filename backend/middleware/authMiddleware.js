import jwt from "jsonwebtoken";
import { sendError } from "../utils/response.js";
import { clearAuthCookie } from "../utils/cookie.js";

const authMiddleware = (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return sendError(
            res,
            401,
            "UNAUTHORIZED",
            "Authentication token is required"
        );
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        return next();
    } catch (error) {
        clearAuthCookie(res);

        return sendError(
            res,
            401,
            "INVALID_TOKEN",
            "Invalid or expired authentication token"
        );
    }

};

export default authMiddleware;