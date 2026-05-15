class PagePool {
  constructor(context, maxPages = 5) {
    this.context = context;
    this.maxPages = maxPages;
    this.pages = [];
  }

  async acquire() {
    if (this.pages.length > 0) {
      return this.pages.pop();
    }

    return await this.context.newPage();
  }

  async release(page) {
    try {
      await page.goto('about:blank');
    } catch {}

    if (this.pages.length < this.maxPages) {
      this.pages.push(page);
    } else {
      await page.close();
    }
  }
}

module.exports = PagePool;
