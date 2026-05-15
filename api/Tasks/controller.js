import db from '../../db/index.js';
import { removePageFromTaskCache } from '../../helpers/task-cache.js';

export const findAll = async (req, res, next) => {
  try {
    const tasks = await db('tasks')
      .join('proxies', function () {
        this.on('tasks.id', '=', 'tasks.id');
      })
      .where({ 'tasks.is_deleted': false })
      .select('tasks.*');
    if (tasks.length === 0) {
      return res.json({ success: true, message: 'Tasks not found', data: tasks });
    }
    return res.json({ success: true, message: 'Tasks successfully found', data: tasks });
  } catch (err) {
    next(err);
  }
};

export const findOne = async (req, res, next) => {
  try {
    const task = await db('tasks')
      .where({ 'tasks.id': req.params.id, 'tasks.is_deleted': false })
      .select('tasks.*')
      .first();
    if (!task) {
      return res.json({ success: true, message: 'Task not found', data: undefined });
    }
    return res.json({ success: true, message: 'Task successfully found', data: task });
  } catch (err) {
    next(err);
  }
};

export const create = async (req, res, next) => {
  try {
    const [task] = await db('tasks').insert(req.body).returning('*');
    return res.json({ success: true, message: 'Task successfully created', data: task });
  } catch (err) {
    next(err);
  }
};

export const update = async (req, res, next) => {
  try {
    const [task] = await db('tasks')
      .where({ id: req.params.id })
      .update({ ...req.body, updated_at: new Date() })
      .returning('*');
    return res.json({ success: true, message: 'Task successfully updated', data: task });
  } catch (err) {
    next(err);
  }
};

export const remove = async (req, res, next) => {
  try {
    await removePageFromTaskCache({ taskId: req.params.id });
    await db('tasks').where({ id: req.params.id }).update({ is_deleted: true });
    return res.json({ success: true, message: 'Task successfully deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

export const startTask = async (req, res, next) => {
  try {
    const task = await db('tasks').where({ id: req.params.id, is_deleted: false }).first();
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found', data: {} });
    }
    const { default: startTask } = await import('../../scripts/start-task.js');
    startTask(task);
    return res.json({ success: true, message: 'Task started', data: task });
  } catch (err) {
    next(err);
  }
};

export const stopTask = async (req, res, next) => {
  try {
    await removePageFromTaskCache({ taskId: req.params.id });
    return res.json({ success: true, message: 'Task stopped', data: {} });
  } catch (err) {
    next(err);
  }
};
