// Update nav links based on login status
fetch('/api/session')
    .then(res => res.json())
    .then(data => {
        const authLinks = document.getElementById('authLinks');
        if (!authLinks) return;
        if (data.user) {
            authLinks.innerHTML = `<a href="/profile">Profile</a> <a href="/logout">Logout</a>`;
        } else {
            authLinks.innerHTML = `<a href="/login">Login</a> <a href="/register">Register</a>`;
        }
    });