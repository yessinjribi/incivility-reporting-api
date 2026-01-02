# 🚀 FRONTEND SETUP & TESTING GUIDE

## 📋 Prerequisites

1. **Node.js 18+** installed
2. **Backend Flask API** running on http://127.0.0.1:5000
3. **Terminal/Command Prompt** access

---

## ⚡ Quick Setup (5 minutes)

### Step 1: Install Dependencies

```powershell
# Navigate to frontend directory
cd frontend

# Install packages (takes 2-3 minutes)
npm install
```

### Step 2: Start Development Server

```powershell
# Start the app
npm run dev
```

You should see:
```
  VITE v5.0.11  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h to show help
```

### Step 3: Open Browser

Visit: **http://localhost:5173**

You should see the landing page with:
- ✅ Orange/Blue gradient hero section
- ✅ "Ensemble pour une Municipalité Meilleure" title
- ✅ Language switcher (FR/EN/AR) in top-right
- ✅ Sign up and login buttons

---

## 🔑 API Keys Needed

### 1. reCAPTCHA (Already Configured)

**Current Status:** ✅ Using Google test keys - **NO ACTION NEEDED for testing**

Test keys in `.env`:
```
VITE_RECAPTCHA_SITE_KEY=6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI
```

These test keys **always pass** validation - perfect for development!

**For Production Only:**
1. Go to: https://www.google.com/recaptcha/admin
2. Register your domain
3. Get your real Site Key
4. Replace in `.env`

### 2. Backend API URL (Already Configured)

**Current Status:** ✅ Points to your Flask backend

```
VITE_API_BASE_URL=http://127.0.0.1:5000/api/v1
```

**No changes needed if backend runs on port 5000**

---

## 🧪 Testing Instructions

### Test 1: Landing Page

**URL:** http://localhost:5173/

**Expected:**
- Hero section with gradient background (#FEB05D orange to #5A7ACD blue)
- All text in French by default
- Responsive on mobile/tablet/desktop
- Smooth scrolling
- Feature cards with hover effects

**Actions:**
1. Scroll through the page
2. Try language switcher (top-right)
3. Click "Créer un Compte" → Should go to registration
4. Click "Se connecter" → Should go to login

---

### Test 2: Language Switching

**Actions:**
1. Click language dropdown (🇫🇷 Français)
2. Select "English" (🇬🇧)
3. Page reloads with English text
4. Try Arabic (🇸🇦) → Layout flips to RTL

**Expected:**
- FR: "Ensemble pour une Municipalité Meilleure"
- EN: "Together for a Better Municipality"
- AR: "معاً من أجل بلدية أفضل" (Right-to-left)

---

### Test 3: Citizen Registration

**URL:** http://localhost:5173/auth/register

**Actions:**
1. Fill form:
   - Full Name: "Ahmed Ben Salem"
   - Email: "test@example.com"
   - Municipality: Select any (e.g., "Tunis")
   - Password: "TestPass@123"
   - Confirm: "TestPass@123"
   - Check "Accept terms"
   - Complete CAPTCHA (will auto-pass with test keys)

2. Click "Créer mon compte"

**Expected:**
- ✅ Success message: "Email de vérification envoyé"
- ✅ Shows email verification pending screen
- ✅ Backend receives POST to `/api/v1/auth/register`

**Check Backend Logs:**
```
POST /api/v1/auth/register 201
```

---

### Test 4: Citizen Login

**URL:** http://localhost:5173/auth/login

**Prerequisites:** Must have registered user in backend database

**Actions:**
1. Enter email: "test@example.com"
2. Enter password: "TestPass@123"
3. Click "Se connecter"

**Expected:**
- ✅ Success toast notification
- ✅ Redirects to `/citizen/dashboard`
- ✅ Dashboard shows "Tableau de bord Citoyen"
- ✅ Navbar shows "Déconnexion" button

**Backend Check:**
```
POST /api/v1/auth/login 200
Response: { "access_token": "...", "refresh_token": "..." }
```

---

### Test 5: Official Login

**URL:** http://localhost:5173/officials/login

**Actions:**
1. Enter email: "admin@system.local"
2. Enter password: "SuperSecureRootAdmin123!"
3. Click "Connexion sécurisée"

**Expected:**
- ✅ Success message
- ✅ Redirects based on role:
  - Mayor → `/mayor/dashboard`
  - Dept Head → `/dept-head/dashboard`
  - Worker → `/worker/tasks`

---

### Test 6: Authentication Flow

**Test Token Storage:**

1. Login as citizen
2. Open Browser DevTools (F12)
3. Go to Application → Local Storage
4. Check for:
   ```
   access_token: "eyJ..."
   refresh_token: "eyJ..."
   user_role: "citizen"
   ```

**Test Protected Routes:**

1. Without login, try: http://localhost:5173/citizen/dashboard
2. Should redirect to `/auth/login`

**Test Logout:**

1. Click "Déconnexion" in navbar
2. Should redirect to landing page
3. Local storage should be cleared

---

## 🔗 Backend Integration Check

### Verify Backend is Running

```powershell
# In backend directory
python app.py
```

Should show:
```
 * Running on http://127.0.0.1:5000
```

### Test Backend Endpoints

Open: http://127.0.0.1:5000/

Should return:
```json
{
  "status": "running",
  "documentation": "/swagger-ui/",
  "message": "Public Incivility Management API"
}
```

### Check CORS is Enabled

In your Flask `app.py`, make sure CORS allows frontend:

```python
from flask_cors import CORS

CORS(app, origins=[
    "http://localhost:5173",  # Frontend dev server
    "http://127.0.0.1:5173"
])
```

---

## 🐛 Troubleshooting

### Issue: "npm install" fails

**Solution:**
```powershell
# Clear npm cache
npm cache clean --force

# Try again
npm install
```

### Issue: "Cannot GET /api/v1/..."

**Problem:** Backend not running

**Solution:**
```powershell
# In backend directory
python app.py
```

### Issue: CORS error in browser console

**Error:** "Access to XMLHttpRequest... blocked by CORS"

**Solution:** Add to backend `app.py`:
```python
from flask_cors import CORS
CORS(app)
```

### Issue: reCAPTCHA not showing

**Problem:** Internet connection or script blocked

**Solution:**
1. Check internet connection
2. Check if `https://www.google.com/recaptcha/api.js` loads
3. Disable ad-blockers temporarily

### Issue: White screen / Nothing renders

**Solution:**
1. Check browser console for errors (F12)
2. Make sure all files are saved
3. Restart dev server: Ctrl+C, then `npm run dev`

### Issue: Hot reload not working

**Solution:**
```powershell
# Stop server (Ctrl+C)
# Clear cache
rm -rf node_modules/.vite

# Restart
npm run dev
```

---

## 📊 What's Included (Part 1)

### ✅ Completed Features

**Pages:**
- ✅ Landing page with hero, features, benefits
- ✅ Citizen registration page
- ✅ Citizen login page
- ✅ Official login page
- ✅ Citizen dashboard (basic)

**Components:**
- ✅ Navbar with auth state
- ✅ Language switcher (FR/EN/AR)
- ✅ Toast notifications
- ✅ Loading spinners

**Services:**
- ✅ API client with Axios
- ✅ Authentication service
- ✅ JWT token management
- ✅ Auto token refresh

**Styling:**
- ✅ Your custom color palette (#F5F2F2, #FEB05D, #5A7ACD, #2B2A2A)
- ✅ Responsive design (mobile-first)
- ✅ RTL support for Arabic
- ✅ Smooth animations

**i18n:**
- ✅ French (default)
- ✅ English
- ✅ Arabic with RTL layout

---

## 🔜 Next Steps (Part 2 & 3)

Ask me to continue with:

**Part 2 - Citizen Features:**
- Multi-step report creation form
- Map integration with Leaflet (location pinning)
- Photo upload with preview & compression
- Report tracking and filtering
- Validation interface
- Comments interface

**Part 3 - Official Features:**
- Mayor dashboard with AI suggestions
- Department head interface
- Field worker task management
- Resource and budget management
- Real-time notifications

---

## 📞 Quick Commands Reference

```powershell
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Stop server
Ctrl + C
```

---

## ✅ Success Checklist

Before moving to Part 2, verify:

- [ ] Landing page loads at http://localhost:5173
- [ ] Language switcher works (FR/EN/AR)
- [ ] Registration form submits to backend
- [ ] Login works and redirects to dashboard
- [ ] Official login works
- [ ] Logout clears tokens and redirects
- [ ] Backend API responds (check with http://127.0.0.1:5000)
- [ ] No errors in browser console
- [ ] Color palette matches (#FEB05D, #5A7ACD, etc.)
- [ ] Responsive on mobile (test with DevTools device toolbar)

---

**🎉 If all tests pass, Part 1 is complete! Ready for Part 2?**
