import { AppError } from '../utils/AppError.js';

// Usage: router.post('/', validate(z.object({ body: z.object({...}) })), handler)
// A single schema can describe body, params and query together, so each
// route declares everything it accepts in one place.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request', details));
    }

    // Use the parsed values so handlers see trimmed, coerced, defaulted data
    // and nothing the schema didn't allow.
    if (result.data.body !== undefined) req.body = result.data.body;
    if (result.data.params !== undefined) req.params = result.data.params;
    // req.query is a read-only getter in Express 5, so store it separately.
    if (result.data.query !== undefined) req.validatedQuery = result.data.query;

    next();
  };
}
