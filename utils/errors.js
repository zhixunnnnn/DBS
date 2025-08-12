const messages = require("./prismaErrorMessages.json");

/**
 * Maps Prisma error codes to HTTP status codes.
 * @type {Record<string, number>}
 */
const STATUS_BY_CODE = Object.freeze({
  P2025: 404, // Record not found
  P2002: 400, // Unique constraint failed
  P2003: 400, // Foreign key constraint failed
});

/**
 * Checks if the error is a Prisma KnownRequestError.
 * @param {any} err
 * @returns {boolean}
 */
function isPrismaKnownRequestError(err) {
  return (
    err &&
    typeof err === "object" &&
    typeof err.code === "string" &&
    err.code.startsWith("P20")
  );
}

/**
 * Checks if the error is a Prisma infrastructure error.
 * @param {any} err
 * @returns {boolean}
 */
function isPrismaInfraError(err) {
  const infraErrorNames = [
    "PrismaClientInitializationError",
    "PrismaClientRustPanicError",
    "PrismaClientUnknownRequestError",
  ];
  return err && infraErrorNames.includes(err.name);
}

/**
 * Creates a normalized error object for known Prisma errors.
 * @param {string} code
 * @param {string} context
 * @returns {Error}
 */
function createPrismaKnownError(code, context = "") {
  const message =
    messages[code] || `Database error${context ? ` in ${context}` : ""}.`;
  const error = new Error(message);
  error.status = STATUS_BY_CODE[code] || 400;
  error.code = code;
  return error;
}

/**
 * Creates a normalized error object for Prisma infrastructure errors.
 * @param {string} context
 * @returns {Error}
 */
function createPrismaInfraError(context = "") {
  const message = `Database infrastructure error${
    context ? ` in ${context}` : ""
  }.`;
  const error = new Error(message);
  error.status = 500;
  return error;
}

/**
 * Handles and normalizes Prisma errors into user-safe errors with HTTP status.
 * Re-throws non-Prisma errors after logging.
 * @param {any} error
 * @param {string} [context]
 * @throws {Error}
 */
function handlePrismaError(error, context = "") {
  if (isPrismaKnownRequestError(error)) {
    throw createPrismaKnownError(error.code, context);
  }
  if (isPrismaInfraError(error)) {
    throw createPrismaInfraError(context);
  }
  console.error(`Unexpected error${context ? ` in ${context}` : ""}:`, error);
  throw error;
}

module.exports = {
  handlePrismaError,
  isPrismaKnownRequestError,
  isPrismaInfraError,
};
