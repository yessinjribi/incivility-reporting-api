# 🔑 API KEYS & CONFIGURATION GUIDE

## Required API Keys

### 1. ✅ reCAPTCHA Site Key (ALREADY CONFIGURED FOR TESTING)

**Current Status:** Using Google's official test keys

**Test Keys (Already in `.env`):**
```env
VITE_RECAPTCHA_SITE_KEY=6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI
```

**What these test keys do:**
- Always pass validation
- No actual verification
- Perfect for development and testing
- Free and no registration needed

**For Production (when deploying):**

1. **Go to:** https://www.google.com/recaptcha/admin
2. **Sign in** with your Google account
3. **Register a new site:**
   - Label: "Incivility Reporting System"
   - reCAPTCHA type: **reCAPTCHA v2** → "I'm not a robot" Checkbox
   - Domains: Add your production domain (e.g., `incivilites.tn`)
   - For testing: add `localhost`
4. **Copy the Site Key**
5. **Update `.env`:**
   ```env
   VITE_RECAPTCHA_SITE_KEY=your-production-site-key-here
   ```

**Cost:** FREE (up to 1 million assessments/month)

---

### 2. ✅ Backend API URL (ALREADY CONFIGURED)

**Current Configuration:**
```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api/v1
```

**When to change:**
- If backend runs on different port
- When deploying to production

**Production example:**
```env
VITE_API_BASE_URL=https://api.incivilites.tn/api/v1
```

---

## Optional API Keys (Not Required for Part 1)

### 3. Map Tiles (Part 2)

**Default:** OpenStreetMap (FREE, no API key needed)

**Why no key needed?**
- Leaflet.js uses free OSM tiles
- No registration required
- Unlimited usage for reasonable traffic
- Tile URL: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`

**Alternative: Mapbox (Optional, better styling):**

1. **Sign up:** https://www.mapbox.com/
2. **Free tier:** 50,000 map loads/month
3. **Get access token**
4. **Add to `.env`:**
   ```env
   VITE_MAPBOX_TOKEN=your-mapbox-token-here
   ```
5. **Update map config** in `src/config/index.js`

**Cost:** FREE tier sufficient for small municipalities

---

### 4. Geocoding Service (Part 2)

**Default:** Nominatim (FREE OpenStreetMap geocoder)

**Why no key needed?**
- Free OSM service
- Reverse geocoding (coordinates → address)
- Forward geocoding (address → coordinates)
- API: `https://nominatim.openstreetmap.org/`

**Usage limits:**
- Max 1 request per second
- Add User-Agent header
- No registration needed

**Alternative: Google Maps Geocoding API:**

1. **Console:** https://console.cloud.google.com/
2. **Enable** Geocoding API
3. **Create** API key
4. **Add to `.env`:**
   ```env
   VITE_GOOGLE_MAPS_KEY=your-google-maps-key
   ```

**Cost:** $5 per 1,000 requests (200 free per month)

---

### 5. WebSocket / Real-time (Part 3)

**Default:** Socket.IO with your Flask backend

**No external API key needed!**
- Socket.IO runs on your Flask server
- Client library already in `package.json`
- Configuration in backend

**Alternative: Pusher (if backend doesn't support WebSocket):**

1. **Sign up:** https://pusher.com/
2. **Free tier:** 100 concurrent connections, 200k messages/day
3. **Get credentials**
4. **Add to `.env`:**
   ```env
   VITE_PUSHER_KEY=your-pusher-key
   VITE_PUSHER_CLUSTER=eu
   ```

**Cost:** FREE tier sufficient

---

### 6. Email Service (Backend Only)

**Used for:** Email verification, notifications

**Already configured in backend** (`services/email.py`)

**Common providers:**
- **SMTP Gmail:** Free (use app passwords)
- **SendGrid:** 100 emails/day free
- **Mailgun:** 5,000 emails/month free
- **Amazon SES:** Very cheap

**No frontend configuration needed** - handled by backend

---

## Current Configuration Summary

### ✅ Working Out of the Box

```env
# .env file (already configured)
VITE_API_BASE_URL=http://127.0.0.1:5000/api/v1
VITE_RECAPTCHA_SITE_KEY=6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI
VITE_FRONTEND_URL=http://localhost:5173
```

**What works immediately:**
- ✅ Landing page
- ✅ Registration (with test CAPTCHA)
- ✅ Login/Logout
- ✅ Authentication
- ✅ API calls to backend
- ✅ Language switching
- ✅ All Part 1 features

**What will work in Part 2 (no keys needed):**
- ✅ Maps (OpenStreetMap)
- ✅ Geocoding (Nominatim)
- ✅ Photo upload (local or your backend storage)

**What will work in Part 3 (no external keys needed):**
- ✅ Real-time notifications (Socket.IO with your backend)
- ✅ Charts (Chart.js - no API)
- ✅ Analytics (your backend data)

---

## Production Checklist

When deploying to production, update:

### Must Update:
- [ ] reCAPTCHA Site Key (get real one from Google)
- [ ] Backend API URL (your production domain)
- [ ] Frontend URL (for CORS)

### Optional (only if using these services):
- [ ] Mapbox token (if using Mapbox instead of OSM)
- [ ] Google Maps key (if using Google Geocoding)
- [ ] Pusher credentials (if using Pusher for real-time)

### Backend Must Update:
- [ ] JWT secret key
- [ ] Email SMTP credentials
- [ ] Database connection string
- [ ] Storage service (if using S3/Cloud Storage)

---

## Cost Summary

### Development (Current Setup)
**Total Cost: $0.00/month** 🎉

All services using free tiers:
- reCAPTCHA: Test keys (free)
- Maps: OpenStreetMap (free)
- Geocoding: Nominatim (free)
- Charts: Chart.js (free, open-source)
- All other features: Your own backend

### Production (Recommended Setup)
**Estimated Cost: $0-5/month**

Breakdown:
- reCAPTCHA: $0 (free tier sufficient)
- OpenStreetMap: $0 (always free)
- Nominatim: $0 (free with rate limits)
- Backend hosting: $5-20/month (VPS/cloud)
- Domain: $10-15/year
- SSL Certificate: $0 (Let's Encrypt)

**Total yearly: ~$100-150 (mostly hosting)**

---

## Getting Production Keys (Step-by-Step)

### Step 1: reCAPTCHA (5 minutes)

```
1. Visit: https://www.google.com/recaptcha/admin
2. Click: "+"  (Register a new site)
3. Label: "Incivility System Production"
4. Type: reCAPTCHA v2 → Checkbox
5. Domains: your-domain.tn
6. Submit
7. Copy "Site Key"
8. Paste in production .env file
9. Also copy "Secret Key" for backend
```

### Step 2: Update .env for Production

```env
# Production .env
VITE_API_BASE_URL=https://api.your-domain.tn/api/v1
VITE_RECAPTCHA_SITE_KEY=your-real-production-key-here
VITE_FRONTEND_URL=https://your-domain.tn
```

### Step 3: Build for Production

```bash
npm run build
```

Output in `dist/` folder - deploy to any static hosting.

---

## Support & Resources

### reCAPTCHA Documentation
- Admin Console: https://www.google.com/recaptcha/admin
- Docs: https://developers.google.com/recaptcha/docs/display

### OpenStreetMap / Leaflet
- Leaflet Docs: https://leafletjs.com/
- OSM Tiles: https://wiki.openstreetmap.org/wiki/Tile_servers
- Nominatim: https://nominatim.org/release-docs/latest/

### Mapbox (Optional)
- Dashboard: https://account.mapbox.com/
- Docs: https://docs.mapbox.com/

---

## FAQ

**Q: Do I need to pay for anything to test Part 1?**
A: No! Everything uses free services or test keys.

**Q: When do I need real API keys?**
A: Only when deploying to production (live website).

**Q: Can I use the app without reCAPTCHA?**
A: Yes, remove reCAPTCHA div from Register.js (not recommended for production).

**Q: Do I need Mapbox?**
A: No, OpenStreetMap works perfectly and is free forever.

**Q: What about Google Maps?**
A: Not needed - OSM is sufficient. Google Maps costs money after free tier.

**Q: Will OSM work for all of Tunisia?**
A: Yes! OSM has excellent coverage in Tunisia.

---

**🎉 Summary: You need ZERO paid API keys to run the complete system!**

Everything works with:
- ✅ Test reCAPTCHA keys (free)
- ✅ OpenStreetMap (free)
- ✅ Nominatim geocoding (free)
- ✅ Your own backend (one-time hosting cost)

Only get paid services if you need:
- Enterprise-level usage (millions of requests)
- Premium map styling (Mapbox)
- Advanced features not in free tiers
