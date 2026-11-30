function createHttpError(statusCode, message, details = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (details) err.details = details;
  return err;
}

function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`
  });
}

function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({
    error: err.name || 'Error',
    message: err.message || 'Internal server error',
    ...(err.details ? { details: err.details } : {})
  });
}

module.exports = {
  createHttpError,
  notFoundHandler,
  errorHandler
};
