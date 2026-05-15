const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

router.get('/metrics', (req, res) => {
  res.json({
    rss: process.memoryUsage().rss,
    heapUsed: process.memoryUsage().heapUsed,
    uptime: process.uptime()
  });
});

router.post('/task/create', (req, res) => {
  res.json({
    success: true,
    task: req.body
  });
});

module.exports = router;
