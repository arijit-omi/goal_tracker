const API_URL = 'http://localhost:3000/api';

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  
  if (token && user) {
    window.location.href = 'dashboard.html';
  }
});

// Toggle password visibility
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const icon = document.getElementById(inputId + 'Icon');
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
}

// Show register form
function showRegister() {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('registerForm').classList.remove('hidden');
  document.getElementById('registerError').classList.add('hidden');
}

// Show login form
function showLogin() {
  document.getElementById('registerForm').classList.add('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
  document.getElementById('loginError').classList.add('hidden');
}

// Handle login form submission
document.getElementById('loginFormElement').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  const errorDiv = document.getElementById('loginError');
  
  errorDiv.classList.add('hidden');

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      errorDiv.textContent = data.error || 'Login failed';
      errorDiv.classList.remove('hidden');
      return;
    }

    // Store token and user data
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    
    // Add to accounts list
    addAccountToList(data.user, data.token);
    
    // Show success message
    showAuthSuccess(`Welcome back, ${data.user.username}!`, 'login');
  } catch (error) {
    errorDiv.textContent = 'Network error. Please try again.';
    errorDiv.classList.remove('hidden');
  }
});

// Handle register form submission
document.getElementById('registerFormElement').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('registerUsername').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  const errorDiv = document.getElementById('registerError');
  
  errorDiv.classList.add('hidden');

  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      errorDiv.textContent = data.error || 'Registration failed';
      errorDiv.classList.remove('hidden');
      return;
    }

    // Store token and user data
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    
    // Add to accounts list
    addAccountToList(data.user, data.token);
    
    // Show success message
    showAuthSuccess(`Account created! Welcome, ${data.user.username}!`, 'register');
  } catch (error) {
    errorDiv.textContent = 'Network error. Please try again.';
    errorDiv.classList.remove('hidden');
  }
});

// Function to add account to localStorage list
function addAccountToList(user, token) {
  let accounts = JSON.parse(localStorage.getItem('accounts') || '[]');
  
  // Check if account already exists
  const existingIndex = accounts.findIndex(acc => acc.user.id === user.id);
  
  if (existingIndex >= 0) {
    // Update existing account
    accounts[existingIndex] = { user, token };
  } else {
    // Add new account
    accounts.push({ user, token });
  }
  
  localStorage.setItem('accounts', JSON.stringify(accounts));
}

// Show success modal
function showAuthSuccess(message, type) {
  // Create modal if it doesn't exist
  let modal = document.getElementById('successModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'successModal';
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
      <div class="glass-effect rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4">
        <div class="text-center">
          <i class="fas fa-check-circle text-6xl text-green-500 mb-4"></i>
          <h2 id="successTitle" class="text-2xl font-bold text-gray-800 mb-4"></h2>
          <p id="successMessage" class="text-gray-600 mb-6"></p>
          <div class="flex space-x-4">
            <button onclick="goToDashboard()" class="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition">
              <i class="fas fa-arrow-right mr-2"></i>Go to Dashboard
            </button>
            <button onclick="continueRegistering()" class="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
              <i class="fas fa-user-plus mr-2"></i>Register Another
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  
  document.getElementById('successMessage').textContent = message;
  modal.style.display = 'flex';
}

// Go to dashboard
function goToDashboard() {
  window.location.href = 'dashboard.html';
}

// Continue registering - close modal and reset form
function continueRegistering() {
  const modal = document.getElementById('successModal');
  modal.style.display = 'none';
  
  // Reset forms
  document.getElementById('loginFormElement').reset();
  document.getElementById('registerFormElement').reset();
  document.getElementById('loginError').classList.add('hidden');
  document.getElementById('registerError').classList.add('hidden');
  
  // Show register form
  showRegister();
}

