import { FilterQuery } from 'mongoose';
import { Server } from 'socket.io';
import { Task, ITask } from '../models/Task';
import { User } from '../models/User';
import { NotFoundError, ValidationError } from '../utils/errors';

export interface TaskFilters {
  status?: string;
  assignee?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  page?: number;
  limit?: number;
}

let io: Server | null = null;

export const setSocketIO = (socketServer: Server): void => {
  io = socketServer;
};

const emitTaskEvent = (event: string, payload: unknown): void => {
  io?.emit(event, payload);
};

export const getTasks = async (filters: TaskFilters) => {
  const query: FilterQuery<ITask> = {};
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  if (filters.status) query.status = filters.status;
  if (filters.assignee) query.assignee = filters.assignee;
  if (filters.dueDateFrom || filters.dueDateTo) {
    query.dueDate = {};
    if (filters.dueDateFrom) query.dueDate.$gte = new Date(filters.dueDateFrom);
    if (filters.dueDateTo) query.dueDate.$lte = new Date(filters.dueDateTo);
  }

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .populate('createdBy', 'name email')
      .populate('assignee', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(query),
  ]);

  return {
    tasks,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

export const getTaskById = async (id: string) => {
  const task = await Task.findById(id)
    .populate('createdBy', 'name email')
    .populate('assignee', 'name email');
  if (!task) throw new NotFoundError('Task not found');
  return task;
};

export const createTask = async (
  data: Partial<ITask> & { createdBy: string }
) => {
  if (data.assignee) {
    const assignee = await User.findById(data.assignee);
    if (!assignee) throw new ValidationError('Assignee not found');
  }

  const task = await Task.create(data);
  const populated = await task.populate([
    { path: 'createdBy', select: 'name email' },
    { path: 'assignee', select: 'name email' },
  ]);

  emitTaskEvent('task:created', populated);
  return populated;
};

export const updateTask = async (id: string, data: Partial<ITask>) => {
  if (data.assignee) {
    const assignee = await User.findById(data.assignee);
    if (!assignee) throw new ValidationError('Assignee not found');
  }

  const task = await Task.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate('createdBy', 'name email')
    .populate('assignee', 'name email');

  if (!task) throw new NotFoundError('Task not found');

  emitTaskEvent('task:updated', task);
  return task;
};

export const deleteTask = async (id: string) => {
  const task = await Task.findByIdAndDelete(id);
  if (!task) throw new NotFoundError('Task not found');
  emitTaskEvent('task:deleted', { _id: id });
  return task;
};
