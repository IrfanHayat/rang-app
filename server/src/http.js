function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function HttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function bad(res, status, error) {
  return res.status(status).json({ error });
}

module.exports = { asyncHandler, HttpError, bad };
