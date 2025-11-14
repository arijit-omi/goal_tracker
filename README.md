# Goal & Habit Tracker

A personal goal and habit tracking application with user authentication, built with HTML, Tailwind CSS, and JavaScript. Features a clean, modern UI with secure login and data persistence using SQLite database.

## Features

- 🔐 **Secure Authentication**: User registration and login with password hashing
- 🎯 **Goal Tracking**: Create, edit, delete, and mark goals as complete
- 🔄 **Habit Tracking**: Track daily habits with streak counting
- 📊 **Statistics Dashboard**: View your progress with visual statistics
- 💾 **Data Persistence**: SQLite database stores all user data securely
- 🎨 **Modern UI**: Beautiful, responsive design with Tailwind CSS
- 📱 **Responsive**: Works on desktop, tablet, and mobile devices

## Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

## Installation & Setup

### 1. Install Dependencies

Open your terminal in the project directory and run:

```bash
npm install
```

This will install all required packages:
- Express (web server)
- SQLite3 (database)
- bcryptjs (password hashing)
- jsonwebtoken (JWT authentication)
- cors (cross-origin resource sharing)
- dotenv (environment variables)

### 2. Environment Configuration

Create a `.env` file in the root directory (optional, defaults are set):

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

**Important**: Change the JWT_SECRET to a secure random string in production!

### 3. Start the Server

Run the following command:

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will start on `http://localhost:3000`

### 4. Open in Browser

Navigate to `http://localhost:3000` in your web browser.

## Usage

### First Time Setup

1. **Register**: Click "Sign Up" on the login page
2. Create your account with:
   - Username
   - Email
   - Password (minimum 6 characters)
3. You'll be automatically logged in and redirected to the dashboard

### Using the Application

#### Goals Tab
- **Create a Goal**: Click "New Goal" button
  - Enter title (required)
  - Add description (optional)
  - Set target date (optional)
- **Mark Complete**: Click the green checkmark button
- **Edit**: Click the blue edit button
- **Delete**: Click the red trash button

#### Habits Tab
- **Create a Habit**: Click "New Habit" button
  - Enter habit name (required)
  - Add description (optional)
  - Select frequency (daily/weekly)
- **Log Daily**: Click "Mark as Complete Today" each day you complete the habit
- **Track Streaks**: View your current streak fire icon 🔥
- **Edit or Delete**: Use the action buttons

## Project Structure

```
goal_tracker/
├── server.js              # Express server and API routes
├── package.json           # Node.js dependencies
├── .env.example           # Environment variables template
├── .gitignore            # Git ignore file
├── goal_tracker.db       # SQLite database (created automatically)
├── public/               # Frontend files
│   ├── index.html        # Login/Register page
│   ├── dashboard.html    # Main dashboard
│   ├── auth.js           # Authentication logic
│   └── dashboard.js      # Goals and habits management
└── README.md             # This file
```

## Database Schema

### Users Table
- `id`: Primary key
- `username`: Unique username
- `email`: Unique email
- `password`: Hashed password
- `created_at`: Account creation timestamp

### Goals Table
- `id`: Primary key
- `user_id`: Foreign key to users
- `title`: Goal title
- `description`: Goal description
- `target_date`: Optional target completion date
- `status`: 'active' or 'completed'
- `created_at`: Creation timestamp
- `completed_at`: Completion timestamp

### Habits Table
- `id`: Primary key
- `user_id`: Foreign key to users
- `name`: Habit name
- `description`: Habit description
- `frequency`: 'daily' or 'weekly'
- `created_at`: Creation timestamp

### Habit Logs Table
- `id`: Primary key
- `habit_id`: Foreign key to habits
- `log_date`: Date of the log entry
- `completed`: Boolean (1 = completed, 0 = not completed)
- `created_at`: Log creation timestamp

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - Login user

### Goals (requires authentication)
- `GET /api/goals` - Get all user goals
- `POST /api/goals` - Create new goal
- `PUT /api/goals/:id` - Update goal
- `DELETE /api/goals/:id` - Delete goal

### Habits (requires authentication)
- `GET /api/habits` - Get all user habits with streaks
- `POST /api/habits` - Create new habit
- `PUT /api/habits/:id` - Update habit
- `DELETE /api/habits/:id` - Delete habit

### Habit Logs (requires authentication)
- `POST /api/habits/:id/log` - Log habit completion for a date
- `GET /api/habits/:id/logs` - Get habit logs for past 30 days

## Security Features

- **Password Hashing**: Passwords are hashed using bcryptjs (10 rounds)
- **JWT Authentication**: Secure token-based authentication
- **SQL Injection Protection**: Parameterized queries
- **User Isolation**: Users can only access their own data
- **Token Expiration**: JWT tokens expire after 7 days

## Development Tips

### VS Code Compatibility
- The project is fully compatible with VS Code
- Use VS Code's integrated terminal to run commands
- Install the "SQLite" extension to view the database
- Use "Live Server" extension for frontend development (optional)

### Debugging
- Server logs appear in the terminal
- Browser console shows frontend errors
- Database file is `goal_tracker.db` (SQLite format)

### Making Changes
- Frontend files are in `/public` directory
- Backend API is in `server.js`
- Database auto-creates on first run
- Restart server after code changes (or use `npm run dev`)

## Troubleshooting

### Port Already in Use
If port 3000 is already in use, change the PORT in `.env` file or modify `server.js`.

### Database Errors
If you encounter database errors:
1. Delete `goal_tracker.db` file
2. Restart the server (it will recreate the database)

### CORS Issues
If you see CORS errors, ensure the frontend is accessing the API from the correct URL (`http://localhost:3000`).

### Authentication Issues
If you're logged out unexpectedly:
1. Clear browser localStorage
2. Log in again
3. Check that JWT_SECRET hasn't changed

## License

This project is open source and available for personal use.

## Support

For issues or questions, please check the code comments or modify as needed for your specific requirements.

