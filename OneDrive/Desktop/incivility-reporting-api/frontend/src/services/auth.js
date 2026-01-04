import { config } from '../config/index.js';

class AuthService {
  constructor() {
    this.user = null;
    this.isAuthenticated = false;
    this.role = null;
  }

  init() {
    const token = this.getAccessToken();
    if (token) {
      this.isAuthenticated = true;
      this.role = localStorage.getItem(config.storageKeys.userRole);
    }
  }

  setAccessToken(token) {
    localStorage.setItem(config.storageKeys.accessToken, token);
  }

  getAccessToken() {
    return localStorage.getItem(config.storageKeys.accessToken);
  }

  setRefreshToken(token) {
    localStorage.setItem(config.storageKeys.refreshToken, token);
  }

  getRefreshToken() {
    return localStorage.getItem(config.storageKeys.refreshToken);
  }

  setUserRole(role) {
    localStorage.setItem(config.storageKeys.userRole, role);
    this.role = role;
  }

  setUserMunicipality(municipalityId) {
    if (municipalityId) {
      localStorage.setItem(config.storageKeys.userMunicipality, municipalityId);
    }
  }

  getUserMunicipality() {
    return localStorage.getItem(config.storageKeys.userMunicipality);
  }

  getUserRole() {
    return localStorage.getItem(config.storageKeys.userRole);
  }

  setUserDepartment(department) {
    if (department) {
      localStorage.setItem(config.storageKeys.userDepartment, department);
    }
  }

  getUserDepartment() {
    return localStorage.getItem(config.storageKeys.userDepartment);
  }

  login(accessToken, refreshToken, role, department) {
    this.setAccessToken(accessToken);
    this.setRefreshToken(refreshToken);
    this.setUserRole(role);
    if (department) {
      this.setUserDepartment(department);
    }
    this.isAuthenticated = true;
    this.role = role;
  }

  logout() {
    localStorage.removeItem(config.storageKeys.accessToken);
    localStorage.removeItem(config.storageKeys.refreshToken);
    localStorage.removeItem(config.storageKeys.userRole);
    localStorage.removeItem(config.storageKeys.userDepartment);
    this.isAuthenticated = false;
    this.role = null;
    this.user = null;
  }

  isLoggedIn() {
    return this.isAuthenticated && !!this.getAccessToken();
  }

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = '/auth/login';
      return false;
    }
    return true;
  }

  requireRole(requiredRole) {
    if (!this.isLoggedIn()) {
      window.location.href = '/auth/login';
      return false;
    }
    if (this.role !== requiredRole) {
      window.location.href = '/';
      return false;
    }
    return true;
  }

  getRoleDashboardPath() {
    switch (this.role) {
      case 'citizen':
        return '/citizen/dashboard';
      case 'mayor':
        return '/mayor/dashboard';
      case 'dept_head':
        return '/dept-head/dashboard';
      case 'field_worker':
        return '/worker/tasks';
      default:
        return '/';
    }
  }
}

export const authService = new AuthService();
