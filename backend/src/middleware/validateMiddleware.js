import AppError from '../utils/AppError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(issues[0]?.message || 'Invalid request data', 400, issues));
    }
    req.body = result.data;
    return next();
  };
}
