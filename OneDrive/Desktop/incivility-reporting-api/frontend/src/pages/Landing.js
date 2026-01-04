import { t } from '../i18n/index.js';
import { LanguageSwitcher } from '../components/LanguageSwitcher.js';
import logoPng from '../assets/logo.png';

export class LandingPage {
  constructor() {
    this.langSwitcher = new LanguageSwitcher();
    this.stats = {
      incidents_resolved: 8947,
      active_citizens: 3256,
      partner_municipalities: 340,
      avg_resolution_days: 2.5
    };
  }

  async init() {
    const container = document.getElementById('app');
    container.innerHTML = this.renderHTML();
    
    // Mount language switcher in the correct container with delay
    const langContainer = document.getElementById('lang-switcher-container');
    if (langContainer) {
      langContainer.innerHTML = this.langSwitcher.render();
      setTimeout(() => {
        this.langSwitcher.mount();
      }, 0);
    }
    
    this.attachEventListeners();
    this.updateStatsDisplay();
  }


  updateStatsDisplay() {
    const formatStat = (value) => {
      if (value >= 1000) {
        const rounded = Math.floor(value / 1000) * 1000;
        return rounded.toLocaleString() + '+';
      }
      return value;
    };

    const elements = {
      'stat-incidents': formatStat(this.stats.incidents_resolved || 2847),
      'stat-citizens': formatStat(this.stats.active_citizens || 1523),
      'stat-municipalities': formatStat(this.stats.partner_municipalities || 12),
      'stat-resolution': (this.stats.avg_resolution_days || 2.3).toFixed(1)
    };

    Object.entries(elements).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = value;
      }
    });
  }

  renderHTML() {
    return `
      <div class="min-h-screen">
        ${this.renderHeader()}
        ${this.renderHero()}
        ${this.renderHowItWorks()}
        ${this.renderKeyFeatures()}
        ${this.renderCitizenBenefits()}
        ${this.renderMunicipalityBenefits()}
        ${this.renderStats()}
        ${this.renderCTA()}
        ${this.renderFooter()}
      </div>
    `;
  }
  renderHTML() {
    return `
      <div class="min-h-screen">
        ${this.renderHeader()}
        ${this.renderHero()}
        ${this.renderHowItWorks()}
        ${this.renderKeyFeatures()}
        ${this.renderCitizenBenefits()}
        ${this.renderMunicipalityBenefits()}
        ${this.renderStats()}
        ${this.renderCTA()}
        ${this.renderFooter()}
      </div>
    `;
  }

  renderHeader() {
    return `
      <header class="bg-white shadow-md sticky top-0 z-50">
        <nav class="max-w-7xl mx-auto px-6 py-3">
          <div class="flex items-center justify-between">
            <!-- Logo -->
            <a href="/" data-link class="flex items-center space-x-3 rtl:space-x-reverse">
              <img src="${logoPng}" alt="Reporty Logo" class="h-24 w-auto">
            </a>

            <!-- Desktop Navigation -->
            <div class="hidden md:flex items-center space-x-6 rtl:space-x-reverse">
              <!-- Municipality Officials Space Button -->
              <a 
                href="/officials/login" 
                data-link 
                class="px-5 py-2.5 text-secondary-600 hover:text-secondary-700 font-medium transition-colors border border-secondary-300 rounded-lg hover:bg-secondary-50"
              >
                ${t('landing.officials_space')}
              </a>
              
              <!-- Citizen Space Button -->
              <a 
                href="/auth/login" 
                data-link 
                class="px-6 py-2.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium shadow-sm"
              >
                ${t('landing.citizen_space')}
              </a>
              
              <!-- Map View Button -->
              <button id="landing-view-map" class="ml-4 px-4 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium">
                🗺️ ${t('landing.viewMap')}
              </button>
              
              <!-- Language Switcher -->
              <div id="lang-switcher-container" class="flex items-center"></div>
            </div>

            <!-- Mobile Menu Button -->
            <button id="mobile-menu-btn" class="md:hidden p-2">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
              </svg>
            </button>
          </div>

          <!-- Mobile Menu -->
          <div id="mobile-menu" class="hidden md:hidden mt-4 pb-4 space-y-3">
            <a href="/officials/login" data-link class="block px-4 py-2 text-secondary-600 hover:bg-neutral-100 rounded border border-secondary-300">
              🏛️ Responsables Municipaux
            </a>
            <a href="/auth/login" data-link class="block px-4 py-2 bg-primary-500 text-white rounded hover:bg-primary-600">
              👤 Citoyens
            </a>
            <div id="mobile-lang-switcher" class="px-4"></div>
          </div>
        </nav>
      </header>
    `;
  }

  renderHero() {
    return `
      <section class="hero-gradient text-white py-20 px-4">
        <div class="max-w-7xl mx-auto text-center">
          <h1 class="text-4xl md:text-6xl font-bold mb-6 fade-in leading-tight text-[#F5F2F2]">
            ${t('landing.hero_title')}
          </h1>
          <p class="text-xl md:text-2xl mb-4 opacity-90 fade-in max-w-3xl mx-auto text-[#F5F2F2]">
            ${t('landing.hero_subtitle')}
          </p>
          <p class="text-lg mb-10 opacity-80 fade-in max-w-4xl mx-auto text-[#F5F2F2]">
            ${t('landing.hero_description')}
          </p>
          
          <!-- CTA Buttons -->
          <div class="flex flex-col sm:flex-row gap-4 justify-center fade-in mb-8">
            <a href="/reports/start" data-link class="btn-primary text-lg px-8 py-4 shadow-lg hover:shadow-xl">
              ${t('landing.btn_report')}
            </a>
            <a href="/auth/register" data-link class="btn-outline bg-white text-primary-500 hover:bg-primary-500 hover:text-white text-lg px-8 py-4 transition-colors">
              ${t('landing.btn_signup')}
            </a>
          </div>
        </div>
      </section>
    `;
  }

  renderHowItWorks() {
    return `
      <section class="py-20 px-4 bg-white">
        <div class="max-w-7xl mx-auto">
          <div class="text-center mb-16">
            <h2 class="section-title text-[#2B2A2A]">${t('landing.how_it_works')}</h2>
            <p class="text-neutral-600 text-lg mt-4 max-w-2xl mx-auto text-[#2B2A2A]">
              ${t('landing.how_it_works_subtitle')}
            </p>
          </div>
          
          <div class="grid md:grid-cols-3 gap-12">
            <!-- Step 1: Locate -->
            <div class="text-center group">
              <div class="feature-icon mx-auto mb-6 bg-primary-600 text-white group-hover:scale-110 transition-transform">
                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </div>
              <h3 class="text-2xl font-bold mb-3 text-[#2B2A2A]">${t('landing.step1_title')}</h3>
              <p class="text-[#2B2A2A] leading-relaxed">${t('landing.step1_desc')}</p>
            </div>

            <!-- Step 2: Report -->
            <div class="text-center group">
              <div class="feature-icon mx-auto mb-6 bg-primary-600 text-white group-hover:scale-110 transition-transform">
                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </div>
              <h3 class="text-2xl font-bold mb-3">${t('landing.step2_title')}</h3>
              <p class="text-neutral-600 leading-relaxed">${t('landing.step2_desc')}</p>
            </div>

            <!-- Step 3: Track -->
            <div class="text-center group">
              <div class="feature-icon mx-auto mb-6 bg-primary-600 text-white group-hover:scale-110 transition-transform">
                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
              <h3 class="text-2xl font-bold mb-3">${t('landing.step3_title')}</h3>
              <p class="text-neutral-600 leading-relaxed">${t('landing.step3_desc')}</p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  renderKeyFeatures() {
    const features = [
      { icon: 'bell', title: t('landing.feature1_title'), desc: t('landing.feature1_desc') },
      { icon: 'users-check', title: t('landing.feature2_title'), desc: t('landing.feature2_desc') },
      { icon: 'chart', title: t('landing.feature3_title'), desc: t('landing.feature3_desc') },
      { icon: 'map', title: t('landing.feature4_title'), desc: t('landing.feature4_desc') },
      { icon: 'award', title: t('landing.feature5_title'), desc: t('landing.feature5_desc') },
      { icon: 'smartphone', title: t('landing.feature6_title'), desc: t('landing.feature6_desc') }
    ];

    return `
      <section class="py-20 px-4 bg-primary-50">
        <div class="max-w-7xl mx-auto">
          <h2 class="section-title text-center mb-16 text-neutral-900">${t('landing.features_title')}</h2>
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            ${features.map(f => this.renderFeatureCard(f.icon, f.title, f.desc)).join('')}
          </div>
        </div>
      </section>
    `;
  }

  renderFeatureCard(icon, title, desc) {
    const iconSVG = this.getIconSVG(icon);
    return `
      <div class="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
        <div class="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4 text-primary-600">
          ${iconSVG}
        </div>
        <h3 class="text-xl font-bold mb-2">${title}</h3>
        <p class="text-neutral-600">${desc}</p>
      </div>
    `;
  }

  getIconSVG(iconName) {
    const icons = {
      'bell': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>',
      'users-check': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>',
      'chart': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>',
      'map': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>',
      'award': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path></svg>',
      'smartphone': '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>'
    };
    return icons[iconName] || icons['bell'];
  }

  renderCitizenBenefits() {
    return `
      <section class="py-20 px-4 bg-white">
        <div class="max-w-7xl mx-auto">
          <div class="text-center mb-12">
            <div class="inline-block p-3 bg-primary-100 rounded-full mb-4">
              <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
              </svg>
            </div>
            <h2 class="section-title text-neutral-900 text-[#2B2A2A]">${t('landing.benefits_citizens')}</h2>
            <p class="text-xl text-neutral-600 mt-4 text-[#2B2A2A]">${t('landing.benefits_citizens_subtitle')}</p>
          </div>
          
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${this.renderBenefitItem(t('landing.benefit1'))}
            ${this.renderBenefitItem(t('landing.benefit2'))}
            ${this.renderBenefitItem(t('landing.benefit3'))}
            ${this.renderBenefitItem(t('landing.benefit4'))}
            ${this.renderBenefitItem(t('landing.benefit5'))}
            ${this.renderBenefitItem(t('landing.benefit6'))}
          </div>
        </div>
      </section>
    `;
  }

  renderMunicipalityBenefits() {
    return `
      <section class="py-20 px-4 bg-primary-50">
        <div class="max-w-7xl mx-auto">
          <div class="text-center mb-12">
            <div class="inline-block p-3 bg-primary-100 rounded-full mb-4">
              <svg class="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
              </svg>
            </div>
            <h2 class="section-title text-neutral-900 text-[#2B2A2A]">${t('landing.benefits_municipalities')}</h2>
            <p class="text-xl text-neutral-600 mt-4 text-[#2B2A2A]">${t('landing.benefits_municipalities_subtitle')}</p>
          </div>
          
          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${this.renderBenefitItem(t('landing.municipal_benefit1'))}
            ${this.renderBenefitItem(t('landing.municipal_benefit2'))}
            ${this.renderBenefitItem(t('landing.municipal_benefit3'))}
            ${this.renderBenefitItem(t('landing.municipal_benefit4'))}
            ${this.renderBenefitItem(t('landing.municipal_benefit5'))}
            ${this.renderBenefitItem(t('landing.municipal_benefit6'))}
          </div>
        </div>
      </section>
    `;
  }

  renderBenefitItem(text) {
    return `
      <div class="flex items-start space-x-3 rtl:space-x-reverse p-4 bg-white rounded-lg">
        <div class="flex-shrink-0 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mt-1">
          <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>
        <p class="text-neutral-700">${text}</p>
      </div>
    `;
  }

  renderStats() {
    return `
      <section class="py-20 px-4 bg-white">
        <div class="max-w-7xl mx-auto">
          <div class="text-center mb-12">
            <h2 class="text-3xl md:text-4xl font-bold mb-4 text-neutral-900">${t('landing.stats_title')}</h2>
          </div>
          
          <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
            <!-- Incidents Resolved -->
            <div class="text-center">
              <div class="text-4xl md:text-5xl font-bold mb-2 text-neutral-900">
                <span id="stat-incidents">0</span>
              </div>
              <p class="text-neutral-700 text-lg">${t('landing.stat_incidents')}</p>
            </div>

            <!-- Active Citizens -->
            <div class="text-center">
              <div class="text-4xl md:text-5xl font-bold mb-2 text-neutral-900">
                <span id="stat-citizens">0</span>
              </div>
              <p class="text-neutral-700 text-lg">${t('landing.stat_citizens')}</p>
            </div>

            <!-- Partner Municipalities -->
            <div class="text-center">
              <div class="text-4xl md:text-5xl font-bold mb-2 text-neutral-900">
                <span id="stat-municipalities">0</span>
              </div>
              <p class="text-neutral-700 text-lg">${t('landing.stat_municipalities')}</p>
            </div>

            <!-- Average Resolution Time -->
            <div class="text-center">
              <div class="text-4xl md:text-5xl font-bold mb-2 text-neutral-900">
                <span id="stat-resolution">0</span>
                <span class="text-3xl">${t('landing.stat_days')}</span>
              </div>
              <p class="text-neutral-700 text-lg">${t('landing.stat_resolution_time')}</p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  renderCTA() {
    return `
      <section class="py-20 px-4 bg-primary-50">
        <div class="max-w-4xl mx-auto text-center">
          <h2 class="text-3xl md:text-5xl font-bold mb-6 text-neutral-900 text-[#2B2A2A]">
            ${t('landing.cta_title')}
          </h2>
          <p class="text-xl text-neutral-700 mb-10 text-[#2B2A2A]">
            ${t('landing.cta_subtitle')}
          </p>
          <a href="/auth/register" data-link class="btn-primary text-lg px-10 py-4 inline-block shadow-lg hover:shadow-xl">
            ${t('landing.cta_button')}
          </a>
        </div>
      </section>
    `;
  }

  renderFooter() {
    return `
      <footer class="bg-[#5A7ACD] text-white py-12 px-4">
        <div class="max-w-7xl mx-auto">
          <div class="grid md:grid-cols-2 gap-12 mb-8">
            <!-- Reporty Info -->
            <div>
              <h3 class="text-2xl font-bold mb-4 text-[#F5F2F2]">Reporty</h3>
              <p class="text-[#F5F2F2]">
                ${t('landing.footer_description')}
              </p>
            </div>

            <!-- Contact Info -->
            <div>
              <h3 class="font-bold text-lg mb-6 text-[#F5F2F2]">${t('landing.footer_contact')}</h3>
              <div class="space-y-4">
                <div>
                  <a href="mailto:contact@reporty.tn" dir="ltr" class="text-[#F5F2F2] hover:opacity-80">contact@reporty.tn</a>
                </div>
                <div>
                  <a href="tel:+21644400557" dir="ltr" class="text-[#F5F2F2] hover:opacity-80">+216 44 400 557</a>
                </div>
                <div>
                  <span class="text-[#F5F2F2]">Tunis, Tunisia</span>
                </div>
              </div>
            </div>
          </div>

          <div class="border-t border-[#F5F2F2] pt-8 text-center text-[#F5F2F2]">
            <p>&copy; 2026 Reporty - ${t('landing.footer_rights')}</p>
          </div>
        </div>
      </footer>
    `;
  }

  attachEventListeners() {
    // Mount language switchers
    const desktopLangContainer = document.getElementById('lang-switcher-container');
    const mobileLangContainer = document.getElementById('mobile-lang-switcher');
    
    if (desktopLangContainer) {
      this.langSwitcher.mount(desktopLangContainer);
    }
    
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
      });
    }

    // Map view button
    const mapBtn = document.getElementById('landing-view-map');
    if (mapBtn) {
      mapBtn.addEventListener('click', () => {
        // navigate to public heatmap
        window.router.navigateTo('/citizen/heatmap');
      });
    }
  }

  destroy() {
    // Cleanup
  }
}
