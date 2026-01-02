import { LanguageSwitcher } from './LanguageSwitcher.js';
import logoPng from '../assets/logo.png';

export class SimpleHeader {
  constructor() {
    this.langSwitcher = new LanguageSwitcher();
  }

  render() {
    return `
      <header class="bg-white shadow-md sticky top-0 z-50">
        <nav class="max-w-7xl mx-auto px-6 py-3">
          <div class="flex items-center justify-between">
            <!-- Logo -->
            <a href="/" data-link class="flex items-center">
              <img src="${logoPng}" alt="Reporty Logo" class="h-24 w-auto">
            </a>

            <!-- Language Switcher -->
            <div id="simple-lang-switcher-container" class="flex items-center"></div>
          </div>
        </nav>
      </header>
    `;
  }

  mount() {
    // Mount language switcher after DOM is ready
    setTimeout(() => {
      const container = document.getElementById('simple-lang-switcher-container');
      if (container) {
        container.innerHTML = this.langSwitcher.render();
        this.langSwitcher.mount();
      }
    }, 0);
  }

  destroy() {
    // Cleanup if needed
  }
}
