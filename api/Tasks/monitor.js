import db from '../../db/index.js';
import logger from '../../helpers/logger.js';
import { checkStock } from '../../helpers/stock-monitor.js';
import {
  setMonitor, clearMonitor, isMonitoring, getAllMonitors,
  addClient, removeClient, broadcastToClients, getMonitor
} from '../../helpers/monitor-store.js';
import startTask from '../../scripts/start-task.js';

const persistMonitorStart = (taskId) =>
  db('active_monitors').insert({ task_id: taskId }).onConflict('task_id').merge().catch(() => {});

const persistMonitorStop = (taskId) =>
  db('active_monitors').where({ task_id: taskId }).del().catch(() => {});

const POLL_MS = 2000;

export const startMonitor = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    const task = await db('tasks').where({ id: taskId, is_deleted: false }).first();
    if (!task) return res.status(404).json({ success: false, message: 'Task not found', data: {} });

    if (isMonitoring(taskId)) {
      return res.json({ success: true, message: 'Already monitoring', data: getMonitor(taskId) });
    }

    const intervalId = setInterval(async () => {
      if (!isMonitoring(taskId)) return;

      const result = await checkStock(task.url);

      setMonitor(taskId, {
        inStock: result.inStock,
        productName: result.productName,
        price: result.price,
        imageUrl: result.imageUrl,
        lastChecked: Date.now(),
        error: result.error
      });

      const status = result.inStock ? 'instock' : (result.blocked ? 'blocked' : 'outofstock');
      broadcastToClients(taskId, {
        status,
        taskId,
        ...result,
        lastChecked: Date.now()
      });

      if (result.inStock) {
        logger.info(`[Monitor] Task ${taskId} — IN STOCK! Firing checkout...`);
        clearMonitor(taskId);

        broadcastToClients(taskId, { status: 'checkout_started', taskId });

        const freshTask = await db('tasks').where({ id: taskId }).first();
        startTask(freshTask).catch((err) => {
          logger.error(`[Monitor] Checkout failed for task ${taskId}: ${err.message}`);
          broadcastToClients(taskId, { status: 'checkout_failed', taskId, error: err.message });
        });
      }
    }, POLL_MS);

    setMonitor(taskId, {
      active: true,
      intervalId,
      taskId,
      url: task.url,
      startedAt: Date.now()
    });

    await persistMonitorStart(taskId);
    logger.info(`[Monitor] Started monitoring task ${taskId}: ${task.url}`);

    const initialCheck = await checkStock(task.url);
    setMonitor(taskId, { ...initialCheck, lastChecked: Date.now() });

    return res.json({
      success: true,
      message: 'Monitoring started',
      data: { taskId, url: task.url, ...initialCheck }
    });
  } catch (err) {
    next(err);
  }
};

export const stopMonitor = async (req, res) => {
  const taskId = parseInt(req.params.id);
  clearMonitor(taskId);
  await persistMonitorStop(taskId);
  logger.info(`[Monitor] Stopped monitoring task ${taskId}`);
  return res.json({ success: true, message: 'Monitor stopped', data: {} });
};

export const restoreMonitors = async () => {
  try {
    const saved = await db('active_monitors')
      .join('tasks', 'active_monitors.task_id', 'tasks.id')
      .where({ 'tasks.is_deleted': false })
      .select('tasks.*');

    if (saved.length === 0) return;

    logger.info(`[Monitor] Restoring ${saved.length} active monitor(s) after restart...`);

    for (const task of saved) {
      if (isMonitoring(task.id)) continue;

      const intervalId = setInterval(async () => {
        if (!isMonitoring(task.id)) return;
        const result = await checkStock(task.url);
        const status = result.inStock ? 'instock' : (result.blocked ? 'blocked' : 'outofstock');
        setMonitor(task.id, { ...result, lastChecked: Date.now() });
        broadcastToClients(task.id, { status, taskId: task.id, ...result, lastChecked: Date.now() });

        if (result.inStock) {
          logger.info(`[Monitor] Task ${task.id} — IN STOCK! Firing checkout...`);
          clearMonitor(task.id);
          await persistMonitorStop(task.id);
          broadcastToClients(task.id, { status: 'checkout_started', taskId: task.id });
          startTask(task).catch(async (err) => {
            logger.error(`[Monitor] Checkout failed for task ${task.id}: ${err.message}`);
            broadcastToClients(task.id, { status: 'checkout_failed', taskId: task.id, error: err.message });
          });
        }
      }, POLL_MS);

      setMonitor(task.id, { active: true, intervalId, taskId: task.id, url: task.url, startedAt: Date.now() });
      logger.info(`[Monitor] Restored monitor for task ${task.id}: ${task.url}`);
    }
  } catch (err) {
    logger.error(`[Monitor] Failed to restore monitors: ${err.message}`);
  }
};

export const streamMonitor = async (req, res) => {
  const taskId = parseInt(req.params.id);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  addClient(taskId, res);

  const current = getMonitor(taskId);
  if (current) {
    res.write(`data: ${JSON.stringify({
      status: current.inStock ? 'instock' : 'outofstock',
      taskId,
      ...current
    })}\n\n`);
  } else {
    res.write(`data: ${JSON.stringify({ status: 'idle', taskId })}\n\n`);
  }

  const heartbeat = setInterval(() => {
    try { res.write(': ping\n\n'); } catch (_) {}
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient(taskId, res);
  });
};

export const getMonitorStatus = (req, res) => {
  const taskId = parseInt(req.params.id);
  const monitor = getMonitor(taskId);
  if (!monitor) {
    return res.json({ success: true, message: 'Not monitoring', data: { active: false } });
  }
  return res.json({ success: true, message: 'Monitor status', data: monitor });
};

export const getAllMonitorStatuses = (_req, res) => {
  const all = getAllMonitors();
  return res.json({ success: true, message: 'All monitors', data: all });
};
