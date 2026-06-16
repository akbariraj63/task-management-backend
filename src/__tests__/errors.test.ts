import { AppError, NotFoundError, ValidationError } from '../utils/errors';

describe('Error classes', () => {
  it('creates AppError with status code', () => {
    const err = new AppError('Test error', 400);
    expect(err.message).toBe('Test error');
    expect(err.statusCode).toBe(400);
    expect(err.isOperational).toBe(true);
  });

  it('creates NotFoundError with 404', () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
  });

  it('creates ValidationError with 400', () => {
    const err = new ValidationError('Invalid input');
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Invalid input');
  });
});
