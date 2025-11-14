const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let currentTab = 'goals';

// Check authentication on page load
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    window.location.href = 'index.html';
    return;
  }

  currentUser = JSON.parse(user);
  document.getElementById('userGreeting').textContent = `Hello, ${currentUser.username}!`;
  
  loadGoals();
  loadHabits();
});

// Logout function
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}

// Go to admin panel
function goToAdmin() {
  window.location.href = 'admin.html';
}

// Switch to a different account
function switchAccount(accountId) {
  const accounts = JSON.parse(localStorage.getItem('accounts') || '[]');
  const account = accounts.find(acc => acc.user.id === accountId);
  
  if (account) {
    localStorage.setItem('token', account.token);
    localStorage.setItem('user', JSON.stringify(account.user));
    location.reload();
  }
}

// Show account switcher modal
function showAccountSwitcher() {
  const accounts = JSON.parse(localStorage.getItem('accounts') || '[]');
  const currentUser = JSON.parse(localStorage.getItem('user'));
  
  if (accounts.length <= 1) {
    alert('No other accounts. Register a new account first!');
    return;
  }
  
  const modal = document.getElementById('accountSwitcherModal');
  const accountsList = document.getElementById('accountsList');
  
  accountsList.innerHTML = accounts.map(acc => `
    <button 
      onclick="switchAccount(${acc.user.id})"
      class="w-full text-left px-4 py-3 hover:bg-gray-100 transition border-b ${acc.user.id === currentUser.id ? 'bg-purple-100 font-bold' : ''}"
    >
      <div class="flex justify-between items-center">
        <div>
          <p class="font-semibold text-gray-800">${escapeHtml(acc.user.username)}</p>
          <p class="text-sm text-gray-600">${escapeHtml(acc.user.email)}</p>
        </div>
        ${acc.user.id === currentUser.id ? '<span class="text-purple-600">✓ Current</span>' : ''}
      </div>
    </button>
  `).join('');
  
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// Close account switcher
function closeAccountSwitcher() {
  document.getElementById('accountSwitcherModal').classList.add('hidden');
  document.getElementById('accountSwitcherModal').classList.remove('flex');
}

// Tab switching
function switchTab(tab) {
  currentTab = tab;
  
  const goalsTab = document.getElementById('goalsTab');
  const habitsTab = document.getElementById('habitsTab');
  const goalsSection = document.getElementById('goalsSection');
  const habitsSection = document.getElementById('habitsSection');
  
  if (tab === 'goals') {
    goalsTab.classList.add('border-2', 'border-purple-600', 'text-purple-600');
    goalsTab.classList.remove('text-gray-600');
    habitsTab.classList.remove('border-2', 'border-purple-600', 'text-purple-600');
    habitsTab.classList.add('text-gray-600');
    goalsSection.classList.remove('hidden');
    habitsSection.classList.add('hidden');
  } else {
    habitsTab.classList.add('border-2', 'border-purple-600', 'text-purple-600');
    habitsTab.classList.remove('text-gray-600');
    goalsTab.classList.remove('border-2', 'border-purple-600', 'text-purple-600');
    goalsTab.classList.add('text-gray-600');
    habitsSection.classList.remove('hidden');
    goalsSection.classList.add('hidden');
  }
}

// API helper function
async function apiCall(endpoint, method = 'GET', body = null) {
  const token = localStorage.getItem('token');
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  const response = await fetch(`${API_URL}${endpoint}`, options);
  
  if (response.status === 401 || response.status === 403) {
    logout();
    return null;
  }
  
  return response;
}

// ==================== GOALS ====================

async function loadGoals() {
  try {
    const response = await apiCall('/goals');
    if (!response) return;
    
    const goals = await response.json();
    displayGoals(goals);
    updateGoalsStats(goals);
  } catch (error) {
    console.error('Error loading goals:', error);
  }
}

function displayGoals(goals) {
  const goalsList = document.getElementById('goalsList');
  
  if (goals.length === 0) {
    goalsList.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <i class="fas fa-bullseye text-6xl mb-4 text-gray-300"></i>
        <p class="text-xl">No goals yet. Create your first goal!</p>
      </div>
    `;
    return;
  }
  
  goalsList.innerHTML = goals.map(goal => {
    const targetDate = goal.target_date ? new Date(goal.target_date) : null;
    const isOverdue = targetDate && targetDate < new Date() && goal.status !== 'completed';
    const daysLeft = targetDate ? Math.ceil((targetDate - new Date()) / (1000 * 60 * 60 * 24)) : null;
    
    return `
      <div class="glass-card rounded-lg p-6 ${goal.status === 'completed' ? 'bg-green-50' : ''} ${isOverdue ? 'border-2 border-red-500' : ''}">
        <div class="flex justify-between items-start mb-4">
          <div class="flex-1">
            <div class="flex items-center space-x-3 mb-2">
              <h3 class="text-xl font-bold text-gray-800 ${goal.status === 'completed' ? 'line-through text-gray-500' : ''}">${escapeHtml(goal.title)}</h3>
              <span class="px-3 py-1 rounded-full text-xs font-semibold ${
                goal.status === 'completed' ? 'bg-green-500 text-white' : 
                goal.status === 'active' ? 'bg-blue-500 text-white' : 
                'bg-gray-500 text-white'
              }">${goal.status}</span>
            </div>
            ${goal.description ? `<p class="text-gray-600 mb-2">${escapeHtml(goal.description)}</p>` : ''}
            <div class="flex items-center space-x-4 text-sm text-gray-500">
              ${targetDate ? `
                <span class="flex items-center ${isOverdue && goal.status !== 'completed' ? 'text-red-600 font-semibold' : ''}">
                  <i class="fas fa-calendar mr-2"></i>
                  Target: ${targetDate.toLocaleDateString()}
                  ${daysLeft !== null ? ` (${daysLeft > 0 ? daysLeft + ' days left' : 'Overdue'})` : ''}
                </span>
              ` : ''}
              <span class="flex items-center">
                <i class="fas fa-clock mr-2"></i>
                Created: ${new Date(goal.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div class="flex space-x-2 ml-4">
            ${goal.status !== 'completed' ? `
              <button 
                onclick="completeGoal(${goal.id})"
                class="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition"
                title="Mark as complete"
              >
                <i class="fas fa-check"></i>
              </button>
            ` : `
              <button 
                onclick="reopenGoal(${goal.id})"
                class="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 transition"
                title="Reopen"
              >
                <i class="fas fa-redo"></i>
              </button>
            `}
            <button 
              onclick="editGoal(${goal.id})"
              class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition"
              title="Edit"
            >
              <i class="fas fa-edit"></i>
            </button>
            <button 
              onclick="deleteGoal(${goal.id})"
              class="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition"
              title="Delete"
            >
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updateGoalsStats(goals) {
  const totalGoals = goals.length;
  const completedGoals = goals.filter(g => g.status === 'completed').length;
  const activeGoals = goals.filter(g => g.status === 'active').length;
  
  document.getElementById('totalGoals').textContent = totalGoals;
  document.getElementById('completedGoals').textContent = completedGoals;
  document.getElementById('activeGoals').textContent = activeGoals;
}

function openGoalModal(goalId = null) {
  const modal = document.getElementById('goalModal');
  const form = document.getElementById('goalForm');
  const title = document.getElementById('goalModalTitle');
  
  if (goalId) {
    // Edit mode - load goal data
    title.textContent = 'Edit Goal';
    loadGoalData(goalId);
  } else {
    // New goal mode
    title.textContent = 'New Goal';
    form.reset();
    document.getElementById('goalId').value = '';
  }
  
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeGoalModal() {
  const modal = document.getElementById('goalModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.getElementById('goalForm').reset();
}

async function loadGoalData(goalId) {
  try {
    const response = await apiCall('/goals');
    if (!response) return;
    
    const goals = await response.json();
    const goal = goals.find(g => g.id === goalId);
    
    if (goal) {
      document.getElementById('goalId').value = goal.id;
      document.getElementById('goalTitle').value = goal.title;
      document.getElementById('goalDescription').value = goal.description || '';
      document.getElementById('goalTargetDate').value = goal.target_date || '';
    }
  } catch (error) {
    console.error('Error loading goal data:', error);
  }
}

document.getElementById('goalForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const goalId = document.getElementById('goalId').value;
  const title = document.getElementById('goalTitle').value;
  const description = document.getElementById('goalDescription').value;
  const target_date = document.getElementById('goalTargetDate').value || null;
  
  try {
    let response;
    if (goalId) {
      // Update existing goal
      response = await apiCall(`/goals/${goalId}`, 'PUT', {
        title,
        description: description || null,
        target_date
      });
    } else {
      // Create new goal
      response = await apiCall('/goals', 'POST', {
        title,
        description: description || null,
        target_date
      });
    }
    
    if (!response) return;
    
    if (response.ok) {
      closeGoalModal();
      loadGoals();
    } else {
      const error = await response.json();
      alert(error.error || 'Failed to save goal');
    }
  } catch (error) {
    console.error('Error saving goal:', error);
    alert('Network error. Please try again.');
  }
});

async function completeGoal(goalId) {
  try {
    const response = await apiCall(`/goals/${goalId}`, 'PUT', { status: 'completed' });
    if (!response) return;
    
    if (response.ok) {
      loadGoals();
    }
  } catch (error) {
    console.error('Error completing goal:', error);
  }
}

async function reopenGoal(goalId) {
  try {
    const response = await apiCall(`/goals/${goalId}`, 'PUT', { status: 'active' });
    if (!response) return;
    
    if (response.ok) {
      loadGoals();
    }
  } catch (error) {
    console.error('Error reopening goal:', error);
  }
}

async function editGoal(goalId) {
  openGoalModal(goalId);
}

async function deleteGoal(goalId) {
  if (!confirm('Are you sure you want to delete this goal?')) {
    return;
  }
  
  try {
    const response = await apiCall(`/goals/${goalId}`, 'DELETE');
    if (!response) return;
    
    if (response.ok) {
      loadGoals();
    }
  } catch (error) {
    console.error('Error deleting goal:', error);
  }
}

// ==================== HABITS ====================

async function loadHabits() {
  try {
    const response = await apiCall('/habits');
    if (!response) return;
    
    const habits = await response.json();
    
    // Check today's logs for each habit
    const today = new Date().toISOString().split('T')[0];
    for (const habit of habits) {
      try {
        const logsResponse = await apiCall(`/habits/${habit.id}/logs`);
        if (logsResponse && logsResponse.ok) {
          const logs = await logsResponse.json();
          const todayLog = logs.find(log => log.log_date === today && log.completed === 1);
          habit.logged_today = !!todayLog;
        }
      } catch (error) {
        console.error('Error fetching habit logs:', error);
        habit.logged_today = false;
      }
    }
    
    displayHabits(habits);
    updateHabitsStats(habits);
  } catch (error) {
    console.error('Error loading habits:', error);
  }
}

function displayHabits(habits) {
  const habitsList = document.getElementById('habitsList');
  
  if (habits.length === 0) {
    habitsList.innerHTML = `
      <div class="text-center py-12 text-gray-500">
        <i class="fas fa-repeat text-6xl mb-4 text-gray-300"></i>
        <p class="text-xl">No habits yet. Create your first habit!</p>
      </div>
    `;
    return;
  }
  
  habitsList.innerHTML = habits.map(habit => {
    const streak = habit.current_streak || 0;
    const today = new Date().toISOString().split('T')[0];
    const isLoggedToday = habit.logged_today || false;
    
    return `
      <div class="glass-card rounded-lg p-6">
        <div class="flex justify-between items-start mb-4">
          <div class="flex-1">
            <div class="flex items-center space-x-3 mb-2">
              <h3 class="text-xl font-bold text-gray-800">${escapeHtml(habit.name)}</h3>
              <span class="px-3 py-1 rounded-full text-xs font-semibold bg-purple-500 text-white">
                ${habit.frequency}
              </span>
              ${streak > 0 ? `
                <span class="px-3 py-1 rounded-full text-xs font-semibold bg-orange-500 text-white flex items-center">
                  <i class="fas fa-fire mr-1"></i>${streak} day${streak !== 1 ? 's' : ''}
                </span>
              ` : ''}
            </div>
            ${habit.description ? `<p class="text-gray-600 mb-2">${escapeHtml(habit.description)}</p>` : ''}
            <div class="flex items-center space-x-4 text-sm text-gray-500 mb-4">
              <span class="flex items-center">
                <i class="fas fa-clock mr-2"></i>
                Created: ${new Date(habit.created_at).toLocaleDateString()}
              </span>
              <span class="flex items-center">
                <i class="fas fa-check-circle mr-2"></i>
                Completed: ${habit.completed_count || 0} times
              </span>
            </div>
            
            <!-- Today's Log Button -->
            <div class="mt-4">
              <button 
                onclick="toggleHabitLog(${habit.id}, '${today}')"
                class="px-6 py-3 rounded-lg font-semibold transition transform hover:scale-105 ${
                  isLoggedToday 
                    ? 'bg-green-500 text-white hover:bg-green-600' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }"
              >
                <i class="fas fa-${isLoggedToday ? 'check-circle' : 'circle'} mr-2"></i>
                ${isLoggedToday ? 'Completed Today' : 'Mark as Complete Today'}
              </button>
            </div>
          </div>
          <div class="flex space-x-2 ml-4">
            <button 
              onclick="editHabit(${habit.id})"
              class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition"
              title="Edit"
            >
              <i class="fas fa-edit"></i>
            </button>
            <button 
              onclick="deleteHabit(${habit.id})"
              class="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition"
              title="Delete"
            >
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function updateHabitsStats(habits) {
  const totalHabits = habits.length;
  const today = new Date().toISOString().split('T')[0];
  let todayLogs = 0;
  let bestStreak = 0;
  
  for (const habit of habits) {
    try {
      const response = await apiCall(`/habits/${habit.id}/logs`);
      if (response && response.ok) {
        const logs = await response.json();
        const todayLog = logs.find(log => log.log_date === today && log.completed === 1);
        if (todayLog) {
          todayLogs++;
        }
      }
      if (habit.current_streak > bestStreak) {
        bestStreak = habit.current_streak;
      }
    } catch (error) {
      console.error('Error fetching habit logs:', error);
    }
  }
  
  document.getElementById('totalHabits').textContent = totalHabits;
  document.getElementById('todayLogs').textContent = todayLogs;
  document.getElementById('bestStreak').textContent = bestStreak;
}

async function toggleHabitLog(habitId, date) {
  try {
    // First check if already logged today
    const logsResponse = await apiCall(`/habits/${habitId}/logs`);
    if (!logsResponse) return;
    
    const logs = await logsResponse.json();
    const todayLog = logs.find(log => log.log_date === date);
    const isCompleted = todayLog && todayLog.completed === 1;
    
    // Toggle: if completed, mark as incomplete (or delete); if not, mark as complete
    const response = await apiCall(`/habits/${habitId}/log`, 'POST', {
      date: date,
      completed: !isCompleted ? 1 : 0
    });
    
    if (!response) return;
    
    if (response.ok) {
      loadHabits();
    }
  } catch (error) {
    console.error('Error toggling habit log:', error);
  }
}

function openHabitModal(habitId = null) {
  const modal = document.getElementById('habitModal');
  const form = document.getElementById('habitForm');
  const title = document.getElementById('habitModalTitle');
  
  if (habitId) {
    title.textContent = 'Edit Habit';
    loadHabitData(habitId);
  } else {
    title.textContent = 'New Habit';
    form.reset();
    document.getElementById('habitId').value = '';
  }
  
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeHabitModal() {
  const modal = document.getElementById('habitModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.getElementById('habitForm').reset();
}

async function loadHabitData(habitId) {
  try {
    const response = await apiCall('/habits');
    if (!response) return;
    
    const habits = await response.json();
    const habit = habits.find(h => h.id === habitId);
    
    if (habit) {
      document.getElementById('habitId').value = habit.id;
      document.getElementById('habitName').value = habit.name;
      document.getElementById('habitDescription').value = habit.description || '';
      document.getElementById('habitFrequency').value = habit.frequency || 'daily';
    }
  } catch (error) {
    console.error('Error loading habit data:', error);
  }
}

document.getElementById('habitForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const habitId = document.getElementById('habitId').value;
  const name = document.getElementById('habitName').value;
  const description = document.getElementById('habitDescription').value;
  const frequency = document.getElementById('habitFrequency').value;
  
  try {
    let response;
    if (habitId) {
      response = await apiCall(`/habits/${habitId}`, 'PUT', {
        name,
        description: description || null,
        frequency
      });
    } else {
      response = await apiCall('/habits', 'POST', {
        name,
        description: description || null,
        frequency
      });
    }
    
    if (!response) return;
    
    if (response.ok) {
      closeHabitModal();
      loadHabits();
    } else {
      const error = await response.json();
      alert(error.error || 'Failed to save habit');
    }
  } catch (error) {
    console.error('Error saving habit:', error);
    alert('Network error. Please try again.');
  }
});

async function editHabit(habitId) {
  openHabitModal(habitId);
}

async function deleteHabit(habitId) {
  if (!confirm('Are you sure you want to delete this habit? All logs will be deleted too.')) {
    return;
  }
  
  try {
    const response = await apiCall(`/habits/${habitId}`, 'DELETE');
    if (!response) return;
    
    if (response.ok) {
      loadHabits();
    }
  } catch (error) {
    console.error('Error deleting habit:', error);
  }
}

// Utility function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

