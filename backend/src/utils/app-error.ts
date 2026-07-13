// Error personalizado para manejar reglas de negocio con status HTTP.
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400
  ) {
    super(message);
  }
}
