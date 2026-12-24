export const sendSuccess = (res, statusCode, message, data = null) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
};

export const sendError = (res, statusCode, code, message) => {
    return res.status(statusCode).json({
        success: false,
        error: {
            code,
            message
        }
    });
};