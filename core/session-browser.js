const { chromium } = require('playwright');

class SessionBrowser {
  static browser;

  static async getBrowser() {
    if (!this.browser) {
      this.browser = await chromium.launchPersistentContext(
        './sessions/main',
        {
          headless: true,
          viewport: {
            width: 1280,
            height: 720
          },
          args: [
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-sandbox'
          ]
        }
      );
    }

    return this.browser;
  }
}

module.exports = SessionBrowser;
