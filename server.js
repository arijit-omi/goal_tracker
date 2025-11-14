const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize SQLite database
const db = new sqlite3.Database('./goal_tracker.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database tables
function initializeDatabase() {
  db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Goals table
    db.run(`CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      target_date DATE,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

    // Habits table
    db.run(`CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      frequency TEXT DEFAULT 'daily',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);

    // Habit logs table (tracks daily completions)
    db.run(`CREATE TABLE IF NOT EXISTS habit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      log_date DATE NOT NULL,
      completed BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
      UNIQUE(habit_id, log_date)
    )`);
  });
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Username or email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }

        const token = jwt.sign(
          { id: this.lastID, username, email },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.status(201).json({
          message: 'User registered successfully',
          token,
          user: { id: this.lastID, username, email }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ? OR email = ?',
    [username, username],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, username: user.username, email: user.email }
      });
    }
  );
});

// Goals Routes
app.get('/api/goals', authenticateToken, (req, res) => {
  db.all(
    'SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, goals) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(goals);
    }
  );
});

app.post('/api/goals', authenticateToken, (req, res) => {
  const { title, description, target_date } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.run(
    'INSERT INTO goals (user_id, title, description, target_date) VALUES (?, ?, ?, ?)',
    [req.user.id, title, description || null, target_date || null],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      db.get('SELECT * FROM goals WHERE id = ?', [this.lastID], (err, goal) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.status(201).json(goal);
      });
    }
  );
});

app.put('/api/goals/:id', authenticateToken, (req, res) => {
  const { title, description, target_date, status } = req.body;
  const goalId = req.params.id;

  let updateFields = [];
  let values = [];

  if (title !== undefined) {
    updateFields.push('title = ?');
    values.push(title);
  }
  if (description !== undefined) {
    updateFields.push('description = ?');
    values.push(description);
  }
  if (target_date !== undefined) {
    updateFields.push('target_date = ?');
    values.push(target_date);
  }
  if (status !== undefined) {
    updateFields.push('status = ?');
    values.push(status);
    if (status === 'completed') {
      updateFields.push('completed_at = CURRENT_TIMESTAMP');
    } else {
      updateFields.push('completed_at = NULL');
    }
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(goalId, req.user.id);

  db.run(
    `UPDATE goals SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Goal not found' });
      }

      db.get('SELECT * FROM goals WHERE id = ?', [goalId], (err, goal) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json(goal);
      });
    }
  );
});

app.delete('/api/goals/:id', authenticateToken, (req, res) => {
  const goalId = req.params.id;

  db.run(
    'DELETE FROM goals WHERE id = ? AND user_id = ?',
    [goalId, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Goal not found' });
      }

      res.json({ message: 'Goal deleted successfully' });
    }
  );
});

// Habits Routes
app.get('/api/habits', authenticateToken, (req, res) => {
  db.all(
    `SELECT h.*, 
     COUNT(hl.id) as total_logs,
     SUM(CASE WHEN hl.completed = 1 THEN 1 ELSE 0 END) as completed_count
     FROM habits h
     LEFT JOIN habit_logs hl ON h.id = hl.habit_id
     WHERE h.user_id = ?
     GROUP BY h.id
     ORDER BY h.created_at DESC`,
    [req.user.id],
    (err, habits) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // Get streak for each habit
      Promise.all(habits.map(habit => getHabitStreak(habit.id)))
        .then(streaks => {
          habits.forEach((habit, index) => {
            habit.current_streak = streaks[index];
          });
          res.json(habits);
        })
        .catch(err => res.status(500).json({ error: 'Error calculating streaks' }));
    }
  );
});

function getHabitStreak(habitId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT log_date, completed FROM habit_logs 
       WHERE habit_id = ? 
       ORDER BY log_date DESC 
       LIMIT 30`,
      [habitId],
      (err, logs) => {
        if (err) {
          return reject(err);
        }

        let streak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < logs.length; i++) {
          const logDate = new Date(logs[i].log_date);
          logDate.setHours(0, 0, 0, 0);
          const daysDiff = Math.floor((today - logDate) / (1000 * 60 * 60 * 24)) - i;

          if (daysDiff === 0 && logs[i].completed === 1) {
            streak++;
          } else if (i === 0 && daysDiff === 1 && logs[i].completed === 1) {
            // Yesterday
            streak++;
          } else {
            break;
          }
        }

        resolve(streak);
      }
    );
  });
}

app.post('/api/habits', authenticateToken, (req, res) => {
  const { name, description, frequency } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  db.run(
    'INSERT INTO habits (user_id, name, description, frequency) VALUES (?, ?, ?, ?)',
    [req.user.id, name, description || null, frequency || 'daily'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      db.get('SELECT * FROM habits WHERE id = ?', [this.lastID], (err, habit) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.status(201).json(habit);
      });
    }
  );
});

app.put('/api/habits/:id', authenticateToken, (req, res) => {
  const { name, description, frequency } = req.body;
  const habitId = req.params.id;

  let updateFields = [];
  let values = [];

  if (name !== undefined) {
    updateFields.push('name = ?');
    values.push(name);
  }
  if (description !== undefined) {
    updateFields.push('description = ?');
    values.push(description);
  }
  if (frequency !== undefined) {
    updateFields.push('frequency = ?');
    values.push(frequency);
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  values.push(habitId, req.user.id);

  db.run(
    `UPDATE habits SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
    values,
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      db.get('SELECT * FROM habits WHERE id = ?', [habitId], (err, habit) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json(habit);
      });
    }
  );
});

app.delete('/api/habits/:id', authenticateToken, (req, res) => {
  const habitId = req.params.id;

  db.run(
    'DELETE FROM habits WHERE id = ? AND user_id = ?',
    [habitId, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      res.json({ message: 'Habit deleted successfully' });
    }
  );
});

// Habit Log Routes
app.post('/api/habits/:id/log', authenticateToken, (req, res) => {
  const habitId = req.params.id;
  const { date, completed } = req.body;

  // Verify habit belongs to user
  db.get('SELECT * FROM habits WHERE id = ? AND user_id = ?', [habitId, req.user.id], (err, habit) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    const logDate = date || new Date().toISOString().split('T')[0];
    const completedValue = completed !== undefined ? completed : 1;

    // Check if log already exists
    db.get(
      'SELECT * FROM habit_logs WHERE habit_id = ? AND log_date = ?',
      [habitId, logDate],
      (err, existingLog) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        if (existingLog) {
          // Update existing log
          db.run(
            'UPDATE habit_logs SET completed = ? WHERE habit_id = ? AND log_date = ?',
            [completedValue, habitId, logDate],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Database error' });
              }
              res.json({ message: 'Habit logged successfully' });
            }
          );
        } else {
          // Insert new log
          db.run(
            'INSERT INTO habit_logs (habit_id, log_date, completed) VALUES (?, ?, ?)',
            [habitId, logDate, completedValue],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Database error' });
              }
              res.json({ message: 'Habit logged successfully' });
            }
          );
        }
      }
    );
  });
});

app.get('/api/habits/:id/logs', authenticateToken, (req, res) => {
  const habitId = req.params.id;

  // Verify habit belongs to user
  db.get('SELECT * FROM habits WHERE id = ? AND user_id = ?', [habitId, req.user.id], (err, habit) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!habit) {
      return res.status(404).json({ error: 'Habit not found' });
    }

    db.all(
      'SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY log_date DESC LIMIT 30',
      [habitId],
      (err, logs) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json(logs);
      }
    );
  });
});

// ==================== ADMIN ROUTES ====================

// Get all users with basic info
app.get('/api/admin/users', (req, res) => {
  db.all(
    `SELECT id, username, email, created_at,
     (SELECT COUNT(*) FROM goals WHERE user_id = users.id) as goals_count,
     (SELECT COUNT(*) FROM habits WHERE user_id = users.id) as habits_count
     FROM users ORDER BY created_at DESC`,
    (err, users) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(users);
    }
  );
});

// Get specific user's goals and habits data
app.get('/api/admin/user/:id/data', (req, res) => {
  const userId = req.params.id;

  // Get user info
  db.get('SELECT id, username, email, created_at FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's goals
    db.all('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, goals) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // Get user's habits with streaks
      db.all(
        `SELECT h.*, 
         COUNT(hl.id) as total_logs,
         SUM(CASE WHEN hl.completed = 1 THEN 1 ELSE 0 END) as completed_count
         FROM habits h
         LEFT JOIN habit_logs hl ON h.id = hl.habit_id
         WHERE h.user_id = ?
         GROUP BY h.id
         ORDER BY h.created_at DESC`,
        [userId],
        async (err, habits) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          // Get streaks for each habit
          Promise.all(habits.map(habit => getHabitStreak(habit.id)))
            .then(streaks => {
              habits.forEach((habit, index) => {
                habit.current_streak = streaks[index];
              });

              res.json({
                user,
                goals,
                habits
              });
            })
            .catch(err => res.status(500).json({ error: 'Error calculating streaks' }));
        }
      );
    });
  });
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});

