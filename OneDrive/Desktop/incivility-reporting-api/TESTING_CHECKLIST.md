# 🧪 Testing Checklist - Part 2 & 3

## Pre-Testing Setup

- [ ] Backend Docker running: `docker ps`
- [ ] Frontend dev server running: `npm run dev`
- [ ] Browser console open (F12)
- [ ] Clear localStorage: `localStorage.clear()`

---

## Part 2: Citizen Features Testing

### ✅ Test 1: Enhanced Dashboard
**URL:** http://localhost:5173/citizen/dashboard

**Checklist:**
- [ ] Stats cards show numbers (or 0 if no data)
- [ ] Quick action cards are clickable
- [ ] Recent reports section loads (or shows empty state)
- [ ] Notifications panel displays
- [ ] All French text displays correctly
- [ ] Language switch changes all text
- [ ] Clicking "Nouveau signalement" navigates to wizard
- [ ] Clicking "Valider à proximité" navigates to validation page
- [ ] Clicking "Voir la carte" navigates to heatmap

**Expected Result:**
- Dashboard loads without errors
- All interactive elements work
- Smooth navigation to other pages

---

### ✅ Test 2: Report Creation Wizard
**URL:** http://localhost:5173/citizen/reports/new

**Step 1: Municipality Selection**
- [ ] Municipality cards load from API (or show error toast)
- [ ] Clicking a municipality card selects it (blue border)
- [ ] "Suivant" button is disabled until selection
- [ ] Progress indicator shows step 1/5

**Step 2: Location Selection**
- [ ] Map loads with tiles
- [ ] Clicking map places marker
- [ ] "Utiliser ma position" button works
- [ ] GPS location updates marker
- [ ] "Suivant" disabled until location pinned

**Step 3: Category Selection**
- [ ] Category cards load with icons
- [ ] Clicking category selects it
- [ ] "Suivant" disabled until selection

**Step 4: Report Details**
- [ ] Title input validates (min 5 characters)
- [ ] Description textarea validates (min 10 characters)
- [ ] Real-time character count or validation feedback
- [ ] "Suivant" disabled until valid

**Step 5: Photo Upload**
- [ ] Drag-and-drop zone visible
- [ ] Clicking "Sélectionner des photos" opens file picker
- [ ] Photo preview grid shows thumbnails
- [ ] Remove button (X) deletes photos
- [ ] Max 10 photos enforced
- [ ] File size validation (max 5MB)
- [ ] Compression reduces file size
- [ ] "Soumettre" button submits form

**Final Validation:**
- [ ] Loading overlay shows "Envoi en cours..."
- [ ] Success toast: "Signalement créé avec succès!"
- [ ] Redirect to /citizen/reports
- [ ] New report appears in list

**Expected Result:**
- Complete 5-step flow without errors
- Report successfully created
- Photos uploaded and compressed

---

### ✅ Test 3: My Reports List
**URL:** http://localhost:5173/citizen/reports

**Checklist:**
- [ ] Reports list loads (or shows empty state)
- [ ] Search input filters in real-time
- [ ] Status filter dropdown works
- [ ] Report cards show correct info:
  - [ ] Title
  - [ ] Description excerpt
  - [ ] Status badge with correct color
  - [ ] Category name
  - [ ] Created date
  - [ ] Photo thumbnail (if exists)
- [ ] Clicking card navigates to details
- [ ] Empty state shows "Créer mon premier signalement"

**Test Search:**
- [ ] Type "route" → filters reports with "route" in title/description
- [ ] Clear search → shows all reports

**Test Filter:**
- [ ] Select "En attente" → shows only pending reports
- [ ] Select "Tous les statuts" → shows all reports

**Expected Result:**
- List displays and filters correctly
- Navigation to details works
- Responsive on mobile

---

### ✅ Test 4: Report Details
**URL:** http://localhost:5173/citizen/reports/123 (use real ID)

**Checklist:**
- [ ] Report title and description display
- [ ] Status badge shows current status
- [ ] Severity badge shows (if exists)
- [ ] Created date formatted correctly
- [ ] Municipality and category names show
- [ ] Map loads with pinned location
- [ ] Photo gallery displays all photos
- [ ] Clicking photo opens lightbox
- [ ] Lightbox keyboard navigation (← → ESC)
- [ ] Timeline shows report lifecycle events
- [ ] Validation count displays
- [ ] Back button returns to list

**Expected Result:**
- All report details load correctly
- Map and photos work properly
- Timeline shows progression

---

### ✅ Test 5: Nearby Reports Validation
**URL:** http://localhost:5173/citizen/validate

**Checklist:**
- [ ] Map loads centered on Tunisia
- [ ] "Détecter ma position" button works
- [ ] Browser asks for location permission
- [ ] User marker appears at GPS location
- [ ] Distance dropdown changes radius
- [ ] Nearby reports load within radius
- [ ] Report cards show distance
- [ ] Report markers appear on map (red)
- [ ] Clicking marker shows popup
- [ ] "Valider" button on each card
- [ ] Empty state if no nearby reports

**Expected Result:**
- GPS location detected
- Nearby reports displayed on map
- Distance filtering works

---

### ✅ Test 6: Incident Heatmap
**URL:** http://localhost:5173/citizen/heatmap

**Checklist:**
- [ ] Full-screen map loads
- [ ] All reports appear as circle markers
- [ ] Marker colors match severity:
  - [ ] Gray (low)
  - [ ] Yellow (medium)
  - [ ] Orange (high)
  - [ ] Red (critical)
- [ ] "🔍 Filtres" button opens sidebar
- [ ] Status filter works
- [ ] Category filter populates from API
- [ ] Severity filter works
- [ ] "Appliquer" button updates map
- [ ] Stats update (total/visible counts)
- [ ] Clicking marker shows popup with:
  - [ ] Title
  - [ ] Description excerpt
  - [ ] Status badge
  - [ ] "Voir les détails" link
- [ ] Legend shows severity colors

**Expected Result:**
- Map shows all incidents
- Filters work correctly
- Markers are color-coded
- Popups navigate to details

---

## Part 3: Official Interfaces Testing

### ✅ Test 7: Mayor Dashboard
**URL:** http://localhost:5173/mayor/dashboard
**Auth:** Login as mayor

**Checklist:**
- [ ] Stats cards show:
  - [ ] Total reports
  - [ ] Active incidents
  - [ ] Resolved this month
  - [ ] Average resolution time
- [ ] AI suggestions section displays
- [ ] Each suggestion shows:
  - [ ] Priority badge (high/medium/low)
  - [ ] Title and description
  - [ ] Action button
- [ ] Recent reports list shows 5 reports
- [ ] Clicking report navigates to details
- [ ] Budget widget shows:
  - [ ] Progress bar
  - [ ] Total/used/remaining amounts
- [ ] Quick actions buttons work
- [ ] Pending approvals section displays

**Expected Result:**
- Mayor-specific data loads
- AI suggestions make sense
- Budget visualization works

---

### ✅ Test 8: Department Head Dashboard
**URL:** http://localhost:5173/dept-head/dashboard
**Auth:** Login as department head

**Checklist:**
- [ ] Stats cards show department data
- [ ] Assigned incidents list displays
- [ ] Status filter changes visible incidents
- [ ] Each incident card shows:
  - [ ] Title and description
  - [ ] Status and severity badges
  - [ ] Location and timestamp
  - [ ] Photo thumbnail
  - [ ] "Assigner" button (if not assigned)
- [ ] Workers sidebar shows:
  - [ ] Worker names
  - [ ] Active task counts
  - [ ] Status indicator (green/orange)
- [ ] Resources sidebar shows inventory
- [ ] "Assigner un agent" modal opens
- [ ] Worker dropdown populates
- [ ] Priority selection works
- [ ] Notes textarea accepts input
- [ ] "Assigner" submits assignment
- [ ] Success toast appears
- [ ] Incident list refreshes

**Expected Result:**
- Department-specific incidents shown
- Assignment workflow complete
- Workers and resources tracked

---

### ✅ Test 9: Field Worker Dashboard
**URL:** http://localhost:5173/worker/dashboard
**Auth:** Login as worker

**Checklist:**
- [ ] Stats cards show:
  - [ ] Assigned tasks
  - [ ] In progress
  - [ ] Completed today
- [ ] Task filter dropdown works
- [ ] Task cards show:
  - [ ] Title and description
  - [ ] Status and priority badges
  - [ ] Location
  - [ ] Time assigned
  - [ ] Photo thumbnail
- [ ] Clicking task opens modal
- [ ] Modal shows:
  - [ ] Full task details
  - [ ] Report photos grid
  - [ ] Instructions from dept head
  - [ ] Map with pinned location
- [ ] Status dropdown updates
- [ ] Progress notes textarea works
- [ ] Changing to "completed" shows photo section
- [ ] Photo uploader appears for completion photos
- [ ] "Sauvegarder" submits update
- [ ] Success toast appears
- [ ] Task list refreshes

**Expected Result:**
- Worker sees assigned tasks
- Can update status and add photos
- Completion workflow works

---

## Cross-Cutting Concerns

### ✅ Authentication & Authorization
- [ ] Citizen can't access /mayor/dashboard (redirect to citizen)
- [ ] Guest redirected to login for protected routes
- [ ] Logout clears tokens and redirects to landing
- [ ] Token refresh works on 401 errors
- [ ] Role-specific nav menu shows correct items

### ✅ Internationalization
- [ ] Language switcher in navbar
- [ ] Changing language updates all text immediately
- [ ] French (default) works
- [ ] English works
- [ ] Arabic works with RTL layout
- [ ] Date formatting respects locale
- [ ] Relative time ("2 hours ago") in correct language

### ✅ Responsive Design
- [ ] Mobile (320px width): All content visible, no horizontal scroll
- [ ] Tablet (768px width): Grid layouts adjust
- [ ] Desktop (1920px width): Proper max-width constraints
- [ ] Touch targets are at least 44x44px
- [ ] Forms work on mobile keyboards

### ✅ Performance
- [ ] Page loads in < 3 seconds
- [ ] Map tiles load progressively
- [ ] Photos compressed before upload
- [ ] Search/filter results instant (< 100ms)
- [ ] No console errors during normal use
- [ ] No memory leaks (check DevTools Memory tab)

### ✅ Error Handling
- [ ] API failures show user-friendly toast
- [ ] Network offline shows error message
- [ ] Invalid form input shows validation errors
- [ ] 404 routes show appropriate message
- [ ] Graceful degradation when features unavailable

---

## Browser Compatibility

### Chrome ✅
- [ ] All features work
- [ ] No console errors
- [ ] CSS renders correctly

### Firefox ✅
- [ ] All features work
- [ ] Map loads properly
- [ ] Photos upload correctly

### Safari ✅
- [ ] All features work
- [ ] Date formatting works
- [ ] FormData submits correctly

### Edge ✅
- [ ] All features work
- [ ] ES6 modules load
- [ ] Leaflet renders properly

---

## Final Verification

### Code Quality
- [ ] No console errors on any page
- [ ] No unused variables (check ESLint)
- [ ] No TODO comments left
- [ ] All functions have clear names
- [ ] Complex logic has comments

### Documentation
- [ ] README has setup instructions
- [ ] API endpoints documented
- [ ] Translation keys follow pattern
- [ ] File structure clear

### Security
- [ ] No hardcoded secrets
- [ ] Tokens stored in localStorage (not cookies)
- [ ] API calls use Authorization header
- [ ] Input sanitized before display

---

## Bug Reporting Template

When you find an issue:

```markdown
## Bug Report

**Page:** [URL where bug occurs]
**Role:** [Citizen/Mayor/Dept Head/Worker]

**Steps to Reproduce:**
1. 
2. 
3. 

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happens]

**Console Errors:**
```
[Paste console errors]
```

**Network Errors:**
```
[Paste failed requests from Network tab]
```

**Screenshots:**
[Attach screenshots]

**Environment:**
- Browser: Chrome 120
- OS: Windows 11
- Node: v24.12.0
```

---

## Testing Sign-Off

**Tester Name:** ___________________  
**Date:** ___________________  
**Overall Status:** ⬜ Pass   ⬜ Fail   ⬜ Pass with minor issues

**Summary:**
_________________________________________________________
_________________________________________________________
_________________________________________________________

**Critical Issues Found:**
1. _____________________________________________________
2. _____________________________________________________
3. _____________________________________________________

**Minor Issues Found:**
1. _____________________________________________________
2. _____________________________________________________
3. _____________________________________________________

**Recommendations:**
_________________________________________________________
_________________________________________________________
_________________________________________________________

---

*Ready for production? Let's debug together! 🚀*
