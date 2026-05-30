const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.use(session({
    secret: 'deepsea-secret-key',
    resave: false,
    saveUninitialized: false
}));

// Set view engine
app.set('view engine', 'html');
app.engine('html', require('fs').readFile);

// Users storage (simple JSON file)
const USERS_FILE = './users.json';
if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}

function getUsers() {
    return JSON.parse(fs.readFileSync(USERS_FILE));
}

function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Routes
app.get('/', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/creature/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'creature.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.get('/profile', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.sendFile(path.join(__dirname, 'views', 'profile.html'));
});

app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    const users = getUsers();
    if (users.find(u => u.username === username)) {
        return res.json({ error: 'exists' });
    }
    const hashed = await bcrypt.hash(password, 10);
    users.push({ username, password: hashed });
    saveUsers(users);
    res.json({ success: true });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const users = getUsers();
    const user = users.find(u => u.username === username);
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.json({ error: 'invalid' });
    }
    req.session.user = { username };
    res.json({ success: true });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/api/session', (req, res) => {
    res.json({ user: req.session.user || null });
});

app.post('/api/favorites', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'not logged in' });
    const { creature } = req.body;
    const users = getUsers();
    const user = users.find(u => u.username === req.session.user.username);
    if (!user.favorites) user.favorites = [];
    const index = user.favorites.indexOf(creature);
    if (index === -1) {
        user.favorites.push(creature);
    } else {
        user.favorites.splice(index, 1);
    }
    saveUsers(users);
    res.json({ favorites: user.favorites });
});

app.get('/api/favorites', (req, res) => {
    if (!req.session.user) return res.json({ favorites: [] });
    const users = getUsers();
    const user = users.find(u => u.username === req.session.user.username);
    res.json({ favorites: user.favorites || [] });
});

app.listen(PORT, () => {
    console.log(`🌊 Deep Sea server running at http://localhost:${PORT}`);
});