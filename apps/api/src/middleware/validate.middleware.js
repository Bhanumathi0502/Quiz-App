function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        message: 'Validation failed',
        errors,
      });
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = { validate };
