// An error we threw on purpose. It carries the HTTP status and a stable,
// machine-readable code, so the error handler can tell expected failures
// (bad input, not found, conflict) apart from real bugs (500).
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
