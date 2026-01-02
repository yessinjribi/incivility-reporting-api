import { t } from '../i18n/index.js';
import { authService } from '../services/auth.js';
import { LanguageSwitcher } from './LanguageSwitcher.js';

export class Navbar {
  constructor() {
    this.langSwitcher = new LanguageSwitcher();
  }

  render() {
    const isLoggedIn = authService.isLoggedIn();
    const role = authService.getUserRole();

    return `
      <nav class="bg-white shadow-sm sticky top-0 z-30">
        <div class="max-w-7xl mx-auto px-4 py-4">
          <div class="flex items-center justify-between">
            <!-- Logo -->
            <a href="/" data-link class="flex items-center space-x-2 rtl:space-x-reverse">
              <span class="text-2xl">🏛️</span>
              <span class="font-bold text-lg text-neutral-800 hidden sm:inline">
                Incivilités
              </span>
            </a>

            <!-- Desktop Menu -->
            <div class="hidden md:flex items-center space-x-6 rtl:space-x-reverse">
              ${!isLoggedIn ? `
                <a href="/auth/register" data-link class="text-neutral-700 hover:text-primary-500 transition">
                  ${t('nav.report')}
                </a>
                <a href="/auth/login" data-link class="text-neutral-700 hover:text-primary-500 transition">
                  ${t('nav.login')}
                </a>
                <a href="/auth/register" data-link class="btn-primary py-2 px-4">
                  ${t('nav.signup')}
                </a>
              ` : role === 'citizen' ? `
                <a href="/citizen/dashboard" data-link class="text-neutral-700 hover:text-primary-blue transition">
                  ${t('nav.dashboard')}
                </a>
                <a href="/citizen/reports" data-link class="text-neutral-700 hover:text-primary-blue transition">
                  ${t('nav.myReports')}
                </a>
                <a href="/citizen/reports/new" data-link class="btn-primary py-2 px-4">
                  + ${t('nav.newReport')}
                </a>
                <button id="logout-btn" class="text-neutral-700 hover:text-red-500 transition">
                  ${t('nav.logout')}
                </button>
              ` : `
                <a href="${this.getDashboardLink(role)}" data-link class="text-neutral-700 hover:text-primary-500 transition">
                  Dashboard
                </a>
                <button id="logout-btn" class="text-neutral-700 hover:text-red-500 transition">
                  ${t('nav.logout')}
                </button>
              `}
              <div id="lang-switcher-container"></div>
            </div>

            <!-- Mobile Menu Button -->
            <button id="mobile-menu-btn" class="md:hidden text-neutral-700">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>
          </div>

          <!-- Mobile Menu -->
          <div id="mobile-menu" class="hidden md:hidden mt-4 pb-4 space-y-3">
            ${!isLoggedIn ? `
              <a href="/auth/register" data-link class="block text-neutral-700 hover:text-primary-500 transition py-2">
                ${t('nav.report')}
              </a>
              <a href="/auth/login" data-link class="block text-neutral-700 hover:text-primary-500 transition py-2">
                ${t('nav.login')}
              </a>
              <a href="/auth/register" data-link class="block btn-primary text-center py-2">
                ${t('nav.signup')}
              </a>
            ` : `
              <a href="${this.getDashboardLink(role)}" data-link class="block text-neutral-700 hover:text-primary-500 transition py-2">
                Dashboard
              </a>
              <button id="logout-btn-mobile" class="block w-full text-left text-neutral-700 hover:text-red-500 transition py-2">
                Déconnexion
              </button>
            `}
          </div>
        </div>
      </nav>
    `;
  }

  mount() {
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
      });
    }

    // Logout buttons
    const logoutBtn = document.getElementById('logout-btn');
    const logoutBtnMobile = document.getElementById('logout-btn-mobile');
    
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }
    if (logoutBtnMobile) {
      logoutBtnMobile.addEventListener('click', () => this.handleLogout());
    }

    // Mount language switcher
    const langContainer = document.getElementById('lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      this.langSwitcher.mount();
    }
  }

  handleLogout() {
    authService.logout();
    window.location.href = '/';
  }

  getDashboardLink(role) {
    return authService.getRoleDashboardPath();
  }
}
