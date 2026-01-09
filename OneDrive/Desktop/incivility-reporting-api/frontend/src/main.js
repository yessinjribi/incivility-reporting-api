import './styles/main.css';
import { router } from './router/index.js';
import { initI18n } from './i18n/index.js';
import { authService } from './services/auth.js';

window.router = router;
window.authService = authService;

// Global error handler - catch everything
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  document.getElementById('app').innerHTML = `
    <div style="padding: 2rem; text-align: center;">
      <h1 style="color: red;">Error Loading Application</h1>
      <p>${event.error?.message || 'Unknown error'}</p>
      <pre style="text-align: left; background: #f5f5f5; padding: 1rem; overflow: auto;">
        ${event.error?.stack || ''}
      </pre>
    </div>
  `;
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  document.getElementById('app').innerHTML = `
    <div style="padding: 2rem; text-align: center;">
      <h1 style="color: red;">Error Loading Application</h1>
      <p>${event.reason?.message || event.reason || 'Unknown error'}</p>
    </div>
  `;
});

// Initialize application
async function initApp() {
  try {
    console.log('Initializing i18n...');
    await initI18n();
    console.log('i18n initialized');

    console.log('Initializing auth service...');
    authService.init();
    console.log('Auth service initialized');

    console.log('Initializing router...');
    router.init();
    console.log('Router initialized');

    // Handle browser back/forward buttons
    window.addEventListener('popstate', () => {
      router.handleRoute(window.location.pathname);
    });

    console.log('Application initialized successfully');
  } catch (error) {
    console.error('Failed to initialize application:', error);
    document.getElementById('app').innerHTML = `
      <div style="padding: 2rem; text-align: center;">
        <h1 style="color: red;">Failed to Initialize Application</h1>
        <p>${error.message}</p>
        <pre style="text-align: left; background: #f5f5f5; padding: 1rem; overflow: auto;">
          ${error.stack}
        </pre>
      </div>
    `;
  }
}

initApp();
