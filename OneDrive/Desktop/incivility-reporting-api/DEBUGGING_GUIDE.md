# 🐛 Debugging Guide - Issue by Issue

## Quick Start Checklist

Before reporting issues, verify:
- [ ] Backend Docker is running: `docker ps` shows containers
- [ ] Frontend dev server is running: Terminal shows "Local: http://localhost:5173"
- [ ] Browser console is open (F12)
- [ ] Network tab is monitoring requests

---

## Common Issues & Fixes

### 1. **Frontend Won't Load / Blank Screen**

**Symptoms:**
- White screen at http://localhost:5173
- Console shows module errors
- Vite dev server crashes

**Debug Steps:**
```bash
# 1. Stop the dev server (Ctrl+C)
# 2. Clear node_modules
cd frontend
Remove-Item -Recurse -Force node_modules

# 3. Reinstall dependencies
npm install

# 4. Restart dev server
npm run dev
```

**Check For:**
- Port 5173 already in use: `netstat -ano | findstr :5173`
- Node.js version: `node --version` (should be 18.x or higher)
- Package.json exists and has "type": "module"

---

### 2. **Router Errors / Page Not Found**

**Symptoms:**
- Clicking links shows blank page
- Console shows "PageClass is not a constructor"
- URL changes but content doesn't

**Debug Steps:**
```javascript
// Open browser console and check:
window.router.routes  // Should show all registered routes
window.router.currentPage  // Should show current page instance

// Check if imports are correct
import { ReportWizard } from '../pages/citizen/ReportWizard.js';
// Make sure .js extension is included!
```

**Common Causes:**
- Missing `.js` extension in imports
- Page class not exported with `export class` or `export default`
- Route not registered in router init()
- Dynamic route parameter extraction failing

**Quick Fix:**
- Open [router/index.js](frontend/src/router/index.js)
- Add console.log in `handleRoute()` to see what's happening
- Check if route exists: `this.routes[path]`

---

### 3. **API 404 / Network Errors**

**Symptoms:**
- Console shows "404 Not Found" for API calls
- Toast notification: "Erreur serveur"
- Network tab shows failed requests

**Debug Steps:**
```javascript
// 1. Check backend is running
// Open: http://127.0.0.1:5000
// Should show API info or 404 (not connection refused)

// 2. Check API base URL
// Open: frontend/src/config/index.js
export const config = {
  apiBaseUrl: 'http://127.0.0.1:5000/api/v1'  // Verify this URL
};

// 3. Test endpoint directly
fetch('http://127.0.0.1:5000/api/v1/municipalities')
  .then(r => r.json())
  .then(console.log)
```

**Check Backend Logs:**
```bash
docker-compose logs backend
# Look for errors, 404s, or missing routes
```

**Mock Data Workaround:**
If backend endpoint doesn't exist yet, add fallback:
```javascript
async loadData() {
  try {
    const response = await api.endpoint.getData();
    this.data = response.data;
  } catch (error) {
    console.warn('Using mock data:', error);
    this.data = [/* mock data */];
  }
}
```

---

### 4. **Photos Not Uploading**

**Symptoms:**
- Submit button hangs on "Envoi en cours..."
- Console shows FormData errors
- Photos don't appear after report creation

**Debug Steps:**
```javascript
// 1. Check file size BEFORE compression
console.log('Original size:', file.size);

// 2. Check compressed size
const compressed = await compressImage(file);
console.log('Compressed size:', compressed.size);

// 3. Check FormData
const formData = new FormData();
formData.append('photo', compressed);
console.log('FormData entries:', [...formData.entries()]);

// 4. Check network request
// Open Network tab → Find POST request → Check "Payload" tab
```

**Common Issues:**
- File too large (>5MB even after compression)
- Backend expects different field name (check backend code)
- CORS issues (backend needs to allow multipart/form-data)
- Photo array vs single photo confusion

**Quick Fix:**
```javascript
// PhotoUploader should return array of File objects
const photos = await this.photoUploader.getFiles();

// Append each photo to FormData
photos.forEach((photo, index) => {
  formData.append(`photos[${index}]`, photo);
});
```

---

### 5. **Map Not Displaying**

**Symptoms:**
- Gray box where map should be
- Console shows "Map container not found"
- Tiles not loading

**Debug Steps:**
```javascript
// 1. Check Leaflet CSS is loaded
// Open: frontend/index.html
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />

// 2. Check map container exists
const container = document.getElementById('mapContainer');
console.log('Container:', container, container?.offsetHeight);

// 3. Wait for DOM before initializing
setTimeout(() => {
  this.map = L.map('mapContainer').setView([lat, lng], zoom);
}, 100);

// 4. Check tiles are loading
// Network tab should show requests to tile.openstreetmap.org
```

**Common Issues:**
- Container has 0 height (add CSS: `height: 400px`)
- Map initialized before DOM ready
- OpenStreetMap tiles blocked (check firewall/network)
- Multiple maps on same element

**Quick Fix:**
```css
/* Add to styles */
#mapContainer {
  width: 100%;
  height: 400px;
  border-radius: 0.5rem;
}
```

---

### 6. **Translations Not Working**

**Symptoms:**
- Text shows translation keys: `reports.create.title`
- Language switch doesn't work
- Console shows i18next errors

**Debug Steps:**
```javascript
// 1. Check i18next is initialized
console.log('i18next ready:', i18next.isInitialized);
console.log('Current language:', i18next.language);

// 2. Check translation exists
console.log('Translation:', i18next.t('reports.create.title'));

// 3. Check all languages
Object.keys(i18next.store.data).forEach(lang => {
  console.log(`${lang}:`, i18next.t('reports.create.title', { lng: lang }));
});

// 4. Force language change
await i18next.changeLanguage('en');
```

**Common Issues:**
- Translation key typo
- Missing translation in one language
- i18next not awaited in main.js
- Nested object path incorrect

**Quick Fix:**
```javascript
// Always use consistent pattern
const t = i18next.t.bind(i18next);
const title = t('reports.create.title'); // NOT i18next.t('...')
```

---

### 7. **Authentication Issues**

**Symptoms:**
- Redirect loop to login page
- "Token expired" errors
- Can't access protected routes

**Debug Steps:**
```javascript
// 1. Check tokens in localStorage
console.log('Access Token:', localStorage.getItem('access_token'));
console.log('Refresh Token:', localStorage.getItem('refresh_token'));
console.log('User Role:', localStorage.getItem('user_role'));

// 2. Check token expiration
const token = localStorage.getItem('access_token');
const payload = JSON.parse(atob(token.split('.')[1]));
console.log('Expires:', new Date(payload.exp * 1000));

// 3. Force re-login
localStorage.clear();
window.location.href = '/auth/login';

// 4. Check API interceptor
// Should automatically refresh on 401
```

**Common Issues:**
- Tokens expired and refresh failed
- Wrong role for route (citizen trying to access /mayor/dashboard)
- Backend changed token format
- CORS preventing token refresh

**Quick Fix:**
```javascript
// Clear everything and re-login
localStorage.clear();
sessionStorage.clear();
// Then login again
```

---

### 8. **Styling Issues / Tailwind Not Working**

**Symptoms:**
- No colors, everything looks plain
- Utility classes don't apply
- Custom colors not working

**Debug Steps:**
```javascript
// 1. Check Tailwind is loaded
// Inspect element → Computed styles should show Tailwind classes

// 2. Check tailwind.config.js
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",  // Make sure this matches your files
  ],
  theme: {
    extend: {
      colors: {
        'primary-orange': '#FEB05D',
        // ... other colors
      }
    }
  }
}

// 3. Rebuild Tailwind
npm run dev  // Should auto-rebuild
```

**Common Issues:**
- PostCSS not configured
- Tailwind config doesn't match file paths
- Custom color names have typos
- Class names don't exist in Tailwind

**Quick Fix:**
```javascript
// Use inline styles temporarily
<div style="background-color: #FEB05D; padding: 1rem;">
  Content
</div>
```

---

### 9. **Component State Issues**

**Symptoms:**
- Data not updating after API call
- Clicking button does nothing
- UI doesn't reflect changes

**Debug Steps:**
```javascript
// 1. Add console.logs everywhere
async loadData() {
  console.log('Loading data...');
  const response = await api.getData();
  console.log('Response:', response);
  this.data = response.data;
  console.log('State updated:', this.data);
  this.render();
  console.log('Render complete');
}

// 2. Check if render() is called
// 3. Check if DOM is actually updated

// 4. Verify event listeners
document.getElementById('myButton')?.addEventListener('click', () => {
  console.log('Button clicked!');
});
```

**Common Issues:**
- Forgetting to call render() after state change
- Event listener not attached (element doesn't exist yet)
- Async/await not used correctly
- Component destroyed before async completes

**Quick Fix:**
```javascript
// Always re-render after state changes
async updateData() {
  await this.loadData();
  await this.render();  // Force re-render
}
```

---

### 10. **Dynamic Routes Not Working**

**Symptoms:**
- `/citizen/reports/123` shows 404
- Clicking report doesn't open details
- Console shows "Route not found"

**Debug Steps:**
```javascript
// 1. Check dynamic route is registered
// router/index.js should have logic like:
if (!route) {
  const match = path.match(/^\/citizen\/reports\/(\d+)$/);
  if (match) {
    params.reportId = match[1];
    route = { PageClass: ReportDetails, ... };
  }
}

// 2. Test regex match
const path = '/citizen/reports/123';
const match = path.match(/^\/citizen\/reports\/(\d+)$/);
console.log('Match:', match); // Should be ['...', '123']

// 3. Check if params are passed
// In ReportDetails constructor:
constructor(params) {
  console.log('Report ID:', params?.reportId);
}
```

**Common Issues:**
- Regex pattern doesn't match URL
- params not passed to page constructor
- renderPage doesn't handle params
- Report ID is string but backend expects number

**Quick Fix:**
```javascript
// Ensure renderPage passes params
renderPage(route) {
  const PageClass = route.PageClass;
  this.currentPage = new PageClass(route.params || {});
  await this.currentPage.init();
}
```

---

## Debugging Tools

### Browser Console Commands
```javascript
// Check router state
window.router.routes
window.router.currentPage

// Check auth state
window.authService.isAuthenticated()
window.authService.getUserRole()

// Test API directly
await window.api.reports.getAll()

// Change language
await window.i18next.changeLanguage('en')

// Check translations
window.i18next.t('reports.create.title')
```

### Network Tab Filters
- **XHR/Fetch:** See API calls
- **CSS:** Check if Tailwind loaded
- **JS:** Check if all modules loaded
- **Img:** Check if images are loading

### Common Console Errors

**"Cannot read property 'render' of undefined"**
→ Page class constructor failed or not instantiated

**"Maximum call stack exceeded"**
→ Infinite render loop or circular reference

**"Failed to fetch"**
→ Backend not running or CORS issue

**"Unexpected token < in JSON"**
→ Backend returned HTML (probably error page) instead of JSON

---

## Emergency Reset

If everything is broken:

```bash
# 1. Stop both frontend and backend
Ctrl+C (in both terminals)

# 2. Clear frontend
cd frontend
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force dist
npm install

# 3. Restart backend
cd ../backend
docker-compose down
docker-compose up --build

# 4. Restart frontend
cd ../frontend
npm run dev

# 5. Clear browser
# - Open DevTools (F12)
# - Application tab → Clear storage → Clear all
# - Hard refresh (Ctrl+Shift+R)
```

---

## Getting Help

When reporting issues, include:

1. **Error message** (exact text from console)
2. **Steps to reproduce** (what you clicked)
3. **Expected behavior** (what should happen)
4. **Actual behavior** (what actually happened)
5. **Screenshots** (console errors, network tab)
6. **Environment**:
   - Node version: `node --version`
   - Browser: Chrome/Firefox/Safari + version
   - OS: Windows/Mac/Linux

**Example Good Bug Report:**
```
Issue: Photos not uploading in ReportWizard

Steps:
1. Login as citizen
2. Click "Nouveau signalement"
3. Complete all 5 steps
4. Upload 2 photos (total 3MB)
5. Click "Soumettre"
6. Loading spinner shows for 5 seconds then error toast

Error Console:
POST http://127.0.0.1:5000/api/v1/reports 400 Bad Request
"photos field is required"

Network Tab:
- Request payload shows empty FormData
- Content-Type: multipart/form-data

Expected: Report should be created with photos
Actual: Error toast "Échec de l'envoi"

Environment:
- Node v24.12.0
- Chrome 120
- Windows 11
```

---

## Pro Tips

1. **Use console.log liberally** - Don't be shy, log everything
2. **Check Network tab first** - API issues are most common
3. **Test in incognito mode** - Rules out cache/extension issues
4. **Use breakpoints** - Set debugger; in code to pause execution
5. **Read error messages carefully** - They usually tell you exactly what's wrong
6. **Check backend logs** - Frontend errors often originate from backend
7. **Simplify** - Comment out code until it works, then add back
8. **Compare working code** - Look at similar features that work
9. **Take breaks** - Fresh eyes catch bugs faster
10. **Google the error** - Someone else has hit this before

---

*Happy debugging! 🐛🔨*
