import { sendError } from "../utils/response.js";

const errorHandler = (err, req, res, next) => {
    console.error(err);

    return sendError(
        res,
        500,
        "INTERNAL_SERVER_ERROR",
        "Something went wrong"
    );
};

export default errorHandler;