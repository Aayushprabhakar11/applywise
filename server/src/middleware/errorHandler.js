export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must be valid JSON.' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: 'Please check the submitted information.' });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'The requested resource ID is invalid.' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  console.error(error);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
