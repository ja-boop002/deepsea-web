const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const path = require('path');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 3000;

// Replace this with your actual connection string from Notepad
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://deepsea:seacreature02@cluster0.0a8piow.mongodb.net/?appName=Cluster0';

let db;
MongoClient.connect(MONGO_URI).then(client => {
    db = client.db('deepsea');
    console.log('Connected to MongoDB!');
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'deepsea-secret',
    resave: false,
    saveUninitialized: false
}));

app.get('/', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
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

app.get('/creature/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'creature.html'));
});

app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    const existing = await db.collection('users').findOne({ username });
    if (existing) return res.json({ error: 'exists' });
    const hashed = await bcrypt.hash(password, 10);
    await db.collection('users').insertOne({ username, password: hashed, favorites: [] });
    res.json({ success: true });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.collection('users').findOne({ username });
    if (!user) return res.json({ error: 'invalid' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ error: 'invalid' });
    req.session.user = { username: user.username };
    res.json({ success: true });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

app.get('/api/session', (req, res) => {
    res.json({ user: req.session.user || null });
});

app.get('/api/favorites', async (req, res) => {
    if (!req.session.user) return res.json({ favorites: [] });
    const user = await db.collection('users').findOne({ username: req.session.user.username });
    res.json({ favorites: user.favorites || [] });
});

app.post('/api/favorites', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'not logged in' });
    const { creature } = req.body;
    const user = await db.collection('users').findOne({ username: req.session.user.username });
    let favorites = user.favorites || [];
    const index = favorites.indexOf(creature);
    if (index === -1) {
        favorites.push(creature);
    } else {
        favorites.splice(index, 1);
    }
    await db.collection('users').updateOne(
        { username: req.session.user.username },
        { $set: { favorites } }
    );
    res.json({ favorites });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
