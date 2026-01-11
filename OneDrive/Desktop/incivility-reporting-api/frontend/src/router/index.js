import { authService } from '../services/auth.js';
import { LandingPage } from '../pages/Landing.js';
import { LoginPage } from '../pages/auth/Login.js';
import { RegisterPage } from '../pages/auth/Register.js';
import { VerifyEmailPage } from '../pages/auth/VerifyEmail.js';
import { OfficialLoginPage } from '../pages/auth/OfficialLogin.js';
import OfficialCompleteSetupPage from '../pages/auth/OfficialCompleteSetup.js';
import { CitizenDashboard } from '../pages/citizen/Dashboard.js';
import { ReportWizard } from '../pages/citizen/ReportWizard.js';
import { MyReports } from '../pages/citizen/MyReports.js';
import { ReportDetails } from '../pages/citizen/ReportDetails.js';
import { NearbyReports } from '../pages/citizen/NearbyReports.js';
import { IncidentHeatmap } from '../pages/citizen/IncidentHeatmap.js';
import { MayorDashboard } from '../pages/mayor/MayorDashboard.js';
import { MayorAnalytics } from '../pages/mayor/MayorAnalyticsClean.js';
import { MayorBudget } from '../pages/mayor/Budget.js';
import MayorReportDetails from '../pages/mayor/ReportDetails.js';
import { DepartmentHeadDashboard } from '../pages/deptHead/DepartmentHeadDashboard.clean.js';
import DeptHeadIncidentDetails from '../pages/deptHead/IncidentDetails.js';
import WorkerDashboard from '../pages/worker/WorkerDashboard.js';
import WorkerIncidentDetails from '../pages/worker/IncidentDetails.js';

class Router {
  constructor() {
    this.routes = {};
    this.currentPage = null;
    this.appContainer = null;
  }

  init() {
    this.appContainer = document.getElementById('app');
    
    // Register all routes
    // Public routes
    this.register('/', LandingPage, false);
    this.register('/auth/login', LoginPage, false);
    this.register('/auth/register', RegisterPage, false);
    this.register('/auth/verify', VerifyEmailPage, false);
    this.register('/officials/login', OfficialLoginPage, false);
    this.register('/officials/complete-setup', OfficialCompleteSetupPage, false);
    this.register('/reports/start', ReportWizard, false);
    this.register('/reports/anonymous', ReportWizard, false); // Anonymous reporting
    
    // Citizen routes
    this.register('/citizen/dashboard', CitizenDashboard, true, 'citizen');
    this.register('/citizen/reports/new', ReportWizard, true, 'citizen');
    this.register('/citizen/reports', MyReports, true, 'citizen');
    this.register('/citizen/validate', NearbyReports, true, 'citizen');
    // Make heatmap public so landing page visitors can view incidents
    this.register('/citizen/heatmap', IncidentHeatmap, false);
    
    // Mayor routes
    this.register('/mayor/dashboard', MayorDashboard, true, 'mayor');
    this.register('/mayor/analytics', MayorAnalytics, true, 'mayor');
    this.register('/mayor/budget', MayorBudget, true, 'mayor');
    
    // Department Head routes
    this.register('/dept-head/dashboard', DepartmentHeadDashboard, true, 'dept_head');
    
    // Worker routes
    // Register both legacy dashboard and new tasks route for field workers
    this.register('/worker/dashboard', WorkerDashboard, true, 'field_worker');
    this.register('/worker/tasks', WorkerDashboard, true, 'field_worker');
    
    // Handle initial route
    this.handleRoute(window.location.pathname);
    
    // Handle link clicks
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-link]')) {
        e.preventDefault();
        const href = e.target.getAttribute('href');
        this.navigate(href);
      }
    });

    // Handle browser back button
    window.addEventListener('popstate', () => {
      this.handleRoute(window.location.pathname);
    });
  }

  register(path, PageClass, requiresAuth = false, requiredRole = null) {
    this.routes[path] = {
      PageClass,
      requiresAuth,
      requiredRole
    };
  }

  navigate(path, options = {}) {
    const { replace = false, state = {} } = options;
    if (replace) {
      window.history.replaceState(state, '', path);
    } else {
      window.history.pushState(state, '', path);
    }
    this.handleRoute(path);
  }

  handleRoute(path) {
    // Normalize path: strip query string and hash so routes match registered paths
    let lookupPath = null;
    try {
      lookupPath = new URL(path, window.location.origin).pathname;
    } catch (e) {
      // If `path` is already a pathname (no origin), fallback to simple split
      lookupPath = String(path).split('?')[0].split('#')[0];
    }

    // Check for dynamic routes (e.g., /citizen/reports/:id)
    let route = this.routes[lookupPath];
    let params = {};
    
    if (!route) {
      // Try to match dynamic routes (citizen and mayor report details)
      const citizenReportMatch = lookupPath.match(/^\/citizen\/reports\/([^/]+)$/);
      const mayorReportMatch = lookupPath.match(/^\/mayor\/reports\/([^/]+)$/);
      const deptHeadIncidentMatch = lookupPath.match(/^\/dept-head\/incidents\/([^/]+)$/);
      const workerTaskMatch = lookupPath.match(/^\/worker\/tasks\/([^/]+)$/);
      if (citizenReportMatch) {
        params.reportId = (citizenReportMatch[1] || '').replace(/:\d+$/, '');
        route = {
          PageClass: ReportDetails,
          requiresAuth: true,
          requiredRole: 'citizen',
          params
        };
      } else if (mayorReportMatch) {
        params.reportId = (mayorReportMatch[1] || '').replace(/:\d+$/, '');
        route = {
          PageClass: MayorReportDetails,
          requiresAuth: true,
          requiredRole: 'mayor',
          params
        };
      } else if (deptHeadIncidentMatch) {
        params.reportId = (deptHeadIncidentMatch[1] || '').replace(/:\d+$/, '');
        route = {
          PageClass: DeptHeadIncidentDetails,
          requiresAuth: true,
          requiredRole: ['dept_head', 'mayor'], // Allow both dept heads and mayors
          params
        };
      } else if (workerTaskMatch) {
        params.reportId = (workerTaskMatch[1] || '').replace(/:\d+$/, '');
        route = {
          PageClass: WorkerIncidentDetails,
          requiresAuth: true,
          requiredRole: 'field_worker',
          params
        };
      }
    }
    
    if (!route) {
      // 404 - Show landing page
      this.renderPage(this.routes['/']);
      return;
    }

    // Check authentication
    if (route.requiresAuth && !authService.isLoggedIn()) {
      this.navigate('/auth/login');
      return;
    }

    // Check role (support both single role and array of roles)
    if (route.requiredRole) {
      const userRole = authService.getUserRole();
      const allowedRoles = Array.isArray(route.requiredRole) ? route.requiredRole : [route.requiredRole];
      if (!allowedRoles.includes(userRole)) {
        this.navigate('/');
        return;
      }
    }

    this.renderPage(route);
  }

  renderPage(route) {
    if (this.currentPage && typeof this.currentPage.destroy === 'function') {
      this.currentPage.destroy();
    }

    // Defensive: ensure we have a valid route object
    if (!route) {
      route = this.routes['/'] || { PageClass: LandingPage };
    }

    // Handle pages with parameters (like ReportDetails)
    if (route.params) {
      this.currentPage = new route.PageClass(route.params.reportId);
    } else {
      this.currentPage = new route.PageClass();
    }
    
    // Call init() if available, otherwise render()
    if (typeof this.currentPage.init === 'function') {
      this.currentPage.init();
    } else if (typeof this.currentPage.render === 'function') {
      this.currentPage.render(this.appContainer);
    }
  }
  
  navigateTo(path, options = {}) {
    this.navigate(path, options);
  }
}

export const router = new Router();
