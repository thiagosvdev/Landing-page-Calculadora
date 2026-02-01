const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = 'your-secret-key'; // In production, use environment variable
const USERS_FILE = path.join(__dirname, 'users.json');
const GRADES_FILE = path.join(__dirname, 'grades.json');
const TODOS_FILE = path.join(__dirname, 'todos.json');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serve os arquivos do site (html, css, js)

// Força o envio do seu index.html quando acessar a raiz
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Load data from files
function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading users:', error);
  }
  return [];
}

function saveUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error('Error saving users:', error);
  }
}

function loadGrades() {
  try {
    if (fs.existsSync(GRADES_FILE)) {
      return JSON.parse(fs.readFileSync(GRADES_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading grades:', error);
  }
  return {};
}

function saveGrades(grades) {
  try {
    fs.writeFileSync(GRADES_FILE, JSON.stringify(grades, null, 2));
  } catch (error) {
    console.error('Error saving grades:', error);
  }
}

function loadTodos() {
  try {
    if (fs.existsSync(TODOS_FILE)) {
      return JSON.parse(fs.readFileSync(TODOS_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('Error loading todos:', error);
  }
  return {};
}

function saveTodos(todos) {
  try {
    fs.writeFileSync(TODOS_FILE, JSON.stringify(todos, null, 2));
  } catch (error) {
    console.error('Error saving todos:', error);
  }
}

// Initialize data
let users = loadUsers();
let grades = loadGrades();
let todos = loadTodos();

// Middleware to verify JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Access token required' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
}

// Register endpoint
app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const existingUser = users.find(user => user.email === email);
  if (existingUser) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = { id: users.length + 1, name, email, password: hashedPassword };
  users.push(user);
  saveUsers(users);

  res.status(201).json({ message: 'User registered successfully' });
});

// Login endpoint
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  // Special handling for admin login
  if (email === 'admin' && password === 'admin') {
    const token = jwt.sign({ id: 0, email: 'admin' }, SECRET_KEY);
    res.json({ token, user: { id: 0, name: 'admin', email: 'admin' } });
    return;
  }

  const user = users.find(u => u.email === email || u.name === email);
  if (!user) {
    return res.status(400).json({ message: 'usuario nao cadastrado' });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(400).json({ message: 'dados incorretos' });
  }

  const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// Get grades endpoint
app.get('/grades', authenticateToken, (req, res) => {
  const userGrades = grades[req.user.id] || {};
  res.json(userGrades);
});

// Save grades endpoint
app.post('/grades', authenticateToken, (req, res) => {
  const { subjectId, name, g1, g2 } = req.body;

  if (!grades[req.user.id]) {
    grades[req.user.id] = {};
  }

  grades[req.user.id][subjectId] = { name, g1, g2 };
  saveGrades(grades);
  res.json({ message: 'Grades saved successfully' });
});

// Get todos endpoint
app.get('/todos', authenticateToken, (req, res) => {
  const userTodos = todos[req.user.id] || {};
  res.json(userTodos);
});

// Save todos endpoint
app.post('/todos', authenticateToken, (req, res) => {
  const { subjectId, tasks } = req.body; // tasks é um array de objetos { text, done }

  if (!todos[req.user.id]) {
    todos[req.user.id] = {};
  }

  todos[req.user.id][subjectId] = tasks;
  saveTodos(todos);
  res.json({ message: 'Todos saved successfully' });
});

// Admin endpoint to get all users (only for admin)
app.get('/admin/users', authenticateToken, (req, res) => {
  // Check if user is admin (you can implement proper admin check)
  if (req.user.email === 'admin') {
    // Return users without passwords
    const usersWithoutPasswords = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password
    }));
    res.json(usersWithoutPasswords);
  } else {
    res.status(403).json({ message: 'Access denied' });
  }
});

// Admin endpoint to update user
app.put('/admin/users/:id', authenticateToken, async (req, res) => {
  if (req.user.email !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }
  const userId = parseInt(req.params.id);
  const { name, email, password } = req.body;

  // Usa == para garantir que encontre mesmo se o ID no JSON for string
  const userIndex = users.findIndex(u => u.id == userId);
  if (userIndex === -1) return res.status(404).json({ message: 'User not found' });

  if (name) users[userIndex].name = name;
  if (email) users[userIndex].email = email;
  if (password) users[userIndex].password = await bcrypt.hash(password, 10);

  saveUsers(users);
  res.json({ message: 'User updated successfully' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
