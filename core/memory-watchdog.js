class MemoryWatchdog {
  constructor(options = {}) {
    this.limitMB = options.limitMB || 850;
    this.onLimit = options.onLimit || (() => {});
  }

  start() {
    setInterval(() => {
      const used = process.memoryUsage().rss / 1024 / 1024;

      console.log(`[MEMORY] ${used.toFixed(2)}MB`);

      if (used >= this.limitMB) {
        this.onLimit(used);
      }
    }, 10000);
  }
}

module.exports = MemoryWatchdog;
