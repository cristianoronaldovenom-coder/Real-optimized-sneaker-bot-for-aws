class TaskQueue {
  constructor(limit = 3) {
    this.limit = limit;
    this.running = 0;
    this.queue = [];
  }

  add(task) {
    this.queue.push(task);
    this.next();
  }

  async next() {
    if (this.running >= this.limit) return;
    if (this.queue.length === 0) return;

    const task = this.queue.shift();

    this.running++;

    try {
      await task();
    } catch (e) {
      console.error(e);
    }

    this.running--;

    this.next();
  }
}

module.exports = TaskQueue;
