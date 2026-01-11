import { changeLanguage, getCurrentLanguage } from '../i18n/index.js';

export class LanguageSwitcher {
  render() {
    const currentLang = getCurrentLanguage();
    const languages = {
      fr: { name: 'Français' },
      en: { name: 'English' },
      ar: { name: 'العربية' }
    };

    return `
      <div class="relative inline-block">
        <button id="lang-switcher-btn" class="h-10 px-6 py-3 text-secondary-600 hover:text-secondary-700 font-medium transition-colors border border-secondary-300 rounded-lg hover:bg-secondary-50 flex items-center space-x-2 rtl:space-x-reverse">
          <span>${languages[currentLang].name}</span>
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
          </svg>
        </button>
        
        <div id="lang-menu" class="hidden absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-[1000] border border-secondary-300">
          ${Object.entries(languages).map(([code, lang]) => `
            <button 
              class="lang-option w-full text-left px-4 py-2 text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 transition font-medium ${code === currentLang ? 'bg-primary-50 text-primary-600 border-l-4 border-primary-600' : ''}"
              data-lang="${code}"
            >
              ${lang.name}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  mount() {
    const btn = document.getElementById('lang-switcher-btn');
    const menu = document.getElementById('lang-menu');
    
    if (!btn || !menu) return;

    // Remove any existing listeners by replacing button
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    const newMenu = document.getElementById('lang-menu');
    
    // Toggle menu
    newBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      newMenu.classList.toggle('hidden');
    });

    // Close menu when clicking outside
    const closeMenuHandler = (e) => {
      if (!newBtn.contains(e.target) && !newMenu.contains(e.target)) {
        newMenu.classList.add('hidden');
      }
    };
    document.addEventListener('click', closeMenuHandler);

    // Handle language selection
    document.querySelectorAll('.lang-option').forEach(option => {
      option.addEventListener('click', (e) => {
        e.preventDefault();
        const lang = e.currentTarget.dataset.lang;
        changeLanguage(lang);
        newMenu.classList.add('hidden');
      });
    });
  }
}
