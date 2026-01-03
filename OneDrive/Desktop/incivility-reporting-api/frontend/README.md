# 🎨 Frontend - Système de Gestion des Incivilités

Modern, responsive frontend built with Vite, Vanilla JavaScript, and Tailwind CSS.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm (or pnpm)
- Backend API running on http://127.0.0.1:5000

### Installation

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Copy environment file
copy .env.example .env

# Start development server (127.0.0.1 for reCAPTCHA)
npm run dev

# Alternatively, expose on the LAN
npm run dev:lan
```

The app will be available at **http://127.0.0.1:5173** by default.

## 🔑 API Keys Required

### 1. reCAPTCHA Site Key
**Current Setup:** Using Google's test keys (will always pass)

**For Production:**
1. Go to https://www.google.com/recaptcha/admin
2. Register your site
3. Choose reCAPTCHA v2 "I'm not a robot" checkbox
4. Add your domain (`127.0.0.1` for the default dev server)
5. Copy the **Site Key**
6. Update `.env`:
   ```
   VITE_RECAPTCHA_SITE_KEY=your-real-site-key-here
   ```

**Alternative - hCaptcha (Free):**
1. Go to https://www.hcaptcha.com/
2. Sign up and get your site key
3. Replace reCAPTCHA script in `index.html`:
   ```html
   <script src="https://js.hcaptcha.com/1/api.js" async defer></script>
   ```
4. Update `.env`:
   ```
   VITE_HCAPTCHA_SITE_KEY=your-hcaptcha-site-key
   ```

### 2. Backend API URL
Already configured in `.env`:
```
VITE_API_BASE_URL=http://127.0.0.1:5000/api/v1
```

**No other API keys needed!** Maps use free OpenStreetMap tiles via Leaflet.

## 📦 Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Navbar.js
│   │   └── LanguageSwitcher.js
│   ├── pages/               # Page components
│   │   ├── Landing.js
│   │   ├── auth/            # Authentication pages
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   └── OfficialLogin.js
│   │   └── citizen/         # Citizen dashboard
│   │       └── Dashboard.js
│   ├── services/            # API & business logic
│   │   ├── api.js           # Axios instance & endpoints
│   │   └── auth.js          # Authentication service
│   ├── i18n/                # Internationalization
│   │   ├── index.js         # i18n setup
│   │   └── translations.js  # FR/EN/AR translations
│   ├── router/              # Client-side routing
│   │   └── index.js
│   ├── utils/               # Utility functions
│   │   ├── toast.js         # Toast notifications
│   │   └── loading.js       # Loading states
│   ├── config/              # App configuration
│   │   └── index.js
│   ├── styles/              # Global styles
│   │   └── main.css         # Tailwind + custom CSS
│   └── main.js              # App entry point
├── index.html               # HTML template
├── package.json             # Dependencies
├── vite.config.js           # Vite configuration
├── tailwind.config.js       # Tailwind CSS config
├── postcss.config.js        # PostCSS config
├── .env                     # Environment variables
└── README.md                # This file
```

## 🎨 Color Palette

```
Light Gray: #F5F2F2
Orange:     #FEB05D
Blue:       #5A7ACD
Dark Gray:  #2B2A2A
```

## 🌍 Supported Languages

- **French (FR)** - Default
- **English (EN)**
- **Arabic (AR)** - With RTL support

Switch languages using the dropdown in the top-right corner.

## 🧪 Testing the App

### 1. Test Landing Page
```bash
npm run dev
```
Visit http://127.0.0.1:5173 - You should see:
- Hero section with gradient
- Features showcase
- Benefits for citizens and municipalities
- Language switcher working

### 2. Test Citizen Registration
1. Click "Créer un Compte"
2. Fill in the form
3. Select a municipality
4. Complete CAPTCHA
5. Submit → Should see email verification message

### 3. Test Citizen Login
1. Click "Se connecter"
2. Enter email & password
3. Submit → Should redirect to dashboard

### 4. Test Official Login
1. Click "Espace Responsable"
2. Enter official email & password
3. Submit → Should redirect based on role (mayor/dept_head/worker)

### 5. Test Language Switching
1. Click language switcher (top-right)
2. Select English or Arabic
3. Page should reload with new language
4. Arabic should show RTL layout

## 🔗 Backend Integration

### API Endpoints Used

**Authentication:**
- POST `/auth/register` - Citizen registration
- POST `/auth/login` - Citizen login
- POST `/auth/verify-email` - Email verification
- POST `/officials/authenticate` - Official login

**Reports:**
- GET `/reports` - List all reports
- POST `/reports` - Create report
- GET `/reports/:caseId` - Get report details
- GET `/reports/me` - My reports

**The frontend is fully connected to your Flask backend!**

## 📱 Features Implemented

### ✅ Part 1 (Current)
- ✅ Landing page with hero, features, benefits
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Multilingual (FR/EN/AR) with RTL support
- ✅ Citizen registration with email verification
- ✅ Citizen login
- ✅ Official login
- ✅ Authentication with JWT tokens
- ✅ Role-based routing
- ✅ Toast notifications
- ✅ Loading states
- ✅ API integration with backend
- ✅ Custom color palette integrated

### 🔜 Part 2 (Next)
- Multi-step report creation form
- Map integration with Leaflet
- Photo upload with preview & compression
- Report tracking and filtering
- Validation interface
- Comments interface
- Heatmap visualization

### 🔜 Part 3 (Future)
- Mayor dashboard with analytics
- Department head interface
- Field worker task management
- Resource management
- Budget tracking
- Real-time notifications (WebSocket)

## 🛠️ Development

### Available Scripts

```bash
# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Development Tips

1. **Hot Module Replacement (HMR)** is enabled - changes reflect instantly
2. **Check browser console** for errors
3. **Network tab** to debug API calls
4. **Vue DevTools** not needed (vanilla JS)

### Code Style

- Use ES6+ features (modules, arrow functions, destructuring)
- Components are classes with `render()` and `destroy()` methods
- Follow existing patterns for consistency
- Keep components focused and small

## 🐛 Troubleshooting

### Backend Not Connected
**Error:** "Network Error" or "Failed to fetch"

**Solution:**
1. Make sure Flask backend is running: `python app.py`
2. Check backend URL in `.env` matches your Flask server
3. Check CORS is enabled in Flask backend

### reCAPTCHA Not Working
**Error:** "Please complete the CAPTCHA"

**Solution:**
1. Using test keys - should always work
2. Check internet connection (needs to load reCAPTCHA script)
3. For production, get real keys from Google

### Language Not Switching
**Solution:**
1. Check browser console for errors
2. Clear localStorage: `localStorage.clear()`
3. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

### Municipalities Not Loading
**Error:** Empty dropdown in registration

**Solution:**
1. Backend must be running
2. Check `/api/v1/municipalities` endpoint exists
3. Check network tab for failed request

## 📚 Technology Stack

- **Build Tool:** Vite 5.x
- **Language:** Vanilla JavaScript (ES6+)
- **Styling:** Tailwind CSS 3.x
- **HTTP Client:** Axios
- **i18n:** i18next
- **Maps:** Leaflet.js (Part 2)
- **Charts:** Chart.js (Part 2)
- **Icons:** Unicode Emoji (no library needed)

## 🚀 Deployment (Future)

```bash
# Build for production
npm run build

# Outputs to dist/ folder
# Serve with any static hosting (Netlify, Vercel, nginx, etc.)
```

## 📞 Support

For issues or questions:
1. Check this README
2. Check browser console for errors
3. Check backend logs
4. Review the code comments

---

**Built with ❤️ for Tunisian Municipalities**
