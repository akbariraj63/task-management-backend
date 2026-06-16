import { body, query } from 'express-validator';

export const createTaskValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date'),
  body('assignee').optional().isMongoId().withMessage('Invalid assignee ID'),
];

export const updateTaskValidation = [
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('dueDate').optional({ nullable: true }).isISO8601(),
  body('assignee').optional({ nullable: true }).isMongoId(),
];

export const taskQueryValidation = [
  query('status').optional().isIn(['todo', 'in_progress', 'done']),
  query('assignee').optional().isMongoId(),
  query('dueDateFrom').optional().isISO8601(),
  query('dueDateTo').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];
