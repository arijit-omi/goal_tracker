# Goal & Habit Tracker - AI Coding Instructions

## Architecture Overview

This is a full-stack goal and habit tracking application:
- **Backend**: Express.js REST API with SQLite database (`server.js`)
- **Frontend**: Vanilla JavaScript with Tailwind CSS (`public/dashboard.js`, `public/auth.js`)
- **Data Flow**: Frontend stores JWT tokens in localStorage → includes in Authorization headers → backend validates with middleware

**Critical Pattern**: All protected routes require `Authorization: Bearer <token>` header. The `authenticateToken` middleware (line 89 in `server.js`) validates JWT and attaches `req.user` to all authenticated requests.

## Key Service Boundaries & Data Models

### Authentication Flow
- Register: `/api/register` → hashes password with bcryptjs (10 rounds) → returns JWT token (7-day expiry)
- Login: `/api/login` → accepts username OR email → compares against hashed password
- **Frontend Pattern**: `auth.js` stores token+user JSON in localStorage; `dashboard.js` checks this on load (line 21) and logs out on 401/403 responses

### Entity Relationships
- **Users → Goals**: One-to-many. Delete cascades. Goals have `status` ('active'/'completed'), `target_date`, and `completed_at` timestamp
- **Users → Habits**: One-to-many. Delete cascades. Habits have `frequency` ('daily'/'weekly') but frequency filtering isn't yet implemented in UI
- **Habits → Habit Logs**: One-to-many. Logs store date + completion boolean. Streak calculation (lines 344-368 in `server.js`) scans logs backward from today; streak breaks if a day has no completed log

**Streak Logic**: Counts consecutive days where `log_date` matches expected dates and `completed=1`. Edge case: yesterday's completion still counts for today's streak.

## Development Workflows

### Local Development
```bash
npm install           # Install dependencies (express, sqlite3, bcryptjs, jsonwebtoken, cors, dotenv)
npm run dev          # Uses nodemon - auto-restarts on file changes
npm start            # Production start
```

Server runs on `http://localhost:3000`. Database auto-creates as `goal_tracker.db` on first run. Frontend loads from `public/` directory via Express static middleware.

### Environment Setup
`.env` file (optional; defaults work):
```env
PORT=3000
JWT_SECRET=your-super-secret-key-change-in-production
```

**Important**: JWT_SECRET MUST differ between dev/prod. Changing it invalidates all existing tokens.

## Project-Specific Conventions

### API Response Pattern
All endpoints return JSON with `error` field on failure or data on success:
```javascript
// Success
{ message: "...", token, user: { id, username, email }, goals: [...] }

// Error
{ error: "descriptive message" }
```

### Frontend API Calls
Use `apiCall()` helper (line 75-92 in `dashboard.js`):
- Automatically adds Bearer token header
- Returns fetch Response object
- Logs out user on 401/403
- Always check response validity before parsing JSON

**Example**:
```javascript
const response = await apiCall('/goals', 'POST', { title, description, target_date });
if (!response) return;  // User logged out
if (response.ok) { /* success */ }
```

### HTML Escaping
Always use `escapeHtml()` function (line 699) when displaying user input to prevent XSS. Used in goal/habit titles and descriptions.

### Modals
Goals and Habits use identical modal patterns:
- `openModal(id)` - if id provided, load data for edit mode; else reset for create mode
- `closeModal()` - hide and reset form
- Forms auto-populate from API data on edit; empty on create
- Modal divs (goalModal, habitModal) use `hidden` class + flexbox toggle

### Stats Calculations
- **Goals**: Total, completed, active counts updated after every goal change
- **Habits**: Total habits, today's completed logs, best streak
- **Today's Date**: Always use `new Date().toISOString().split('T')[0]` for YYYY-MM-DD format consistency with database

## Integration Points & Dependencies

### External Libraries (in package.json)
- **express 4.18.2**: Web framework
- **sqlite3 5.1.6**: Database (blocking - runs in main thread)
- **bcryptjs 2.4.3**: Password hashing
- **jsonwebtoken 9.0.2**: JWT signing/verification (7-day default expiry)
- **cors 2.8.5**: Enables cross-origin requests
- **dotenv 16.3.1**: Env variable loading
- **nodemon 3.0.1**: Dev-only; auto-reload on file changes

### Database Initialization
`initializeDatabase()` (lines 33-62) creates 4 tables if missing:
- Users (id, username, email, password_hash, created_at)
- Goals (id, user_id, title, description, target_date, status, created_at, completed_at)
- Habits (id, user_id, name, description, frequency, created_at)
- Habit Logs (id, habit_id, log_date, completed, created_at with UNIQUE(habit_id, log_date))

**Cross-tab Communication**: Frontend switches between goals/habits tabs using DOM class toggles (lines 53-71 in `dashboard.js`). No shared state between tabs except via API.

## Common Patterns to Maintain

1. **User Isolation**: All queries filter by `user_id`. Never expose another user's data.
2. **Validation**: Frontend validates (required fields, password length). Backend re-validates (all endpoint handlers check required fields).
3. **Error Handling**: Catch database errors as "Database error"; validation failures as specific messages (e.g., "Username already exists")
4. **Timestamps**: Always use SQLite `CURRENT_TIMESTAMP` for created_at; JavaScript `new Date()` for calculations
5. **Button States**: Edit/delete/complete buttons appear conditionally based on `goal.status` or `habit` state (lines 237-254 for goals)

## When Making Changes

- **Adding Endpoints**: Remember to add `authenticateToken` middleware if user-specific
- **Modifying Database**: Update `initializeDatabase()` function; migrations not needed (auto-creates on first run)
- **Updating Frontend**: Changes to `dashboard.js` usually affect both goals and habits - keep patterns parallel
- **CSS**: Uses Tailwind via CDN in HTML files; classes like `glass-card`, `hidden`, `flex` are standard
- **Testing Locally**: Clear localStorage in browser DevTools to test login flow; delete `goal_tracker.db` to reset database state
