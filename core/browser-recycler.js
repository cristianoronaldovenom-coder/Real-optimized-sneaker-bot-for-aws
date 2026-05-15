class BrowserRecycler {
  constructor(context, maxTasks = 50) {
    this.context = context;
    this.maxTasks = maxTasks;
    this.count = 0;
  }

  async track() {
    this.count++;

    if (this.count >= this.maxTasks) {
      console.log('[BROWSER] Recycling context');

      try {
        await this.context.close();
      } catch {}

      this.count = 0;
    }
  }
}

module.exports = BrowserRecycler;
