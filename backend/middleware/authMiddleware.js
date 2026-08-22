const jwt = require('jsonwebtoken');
const db = require('../config/db');

const protect = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer')) {
        return res.status(401).json({ message: 'Not authorized — no token provided' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Session expired — please log in again' });
        }
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token — please log in again' });
        }
        return res.status(401).json({ message: 'Not authorized — token verification failed' });
    }
};

const adminOnly = async (req, res, next) => {
    try {
        const [users] = await db.execute('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0 || users[0].role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }
        req.user.role = 'admin';
        next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Unable to verify admin access' });
    }
};

const userOnly = async (req, res, next) => {
    try {
        const [users] = await db.execute('SELECT role FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0 || users[0].role !== 'user') {
            return res.status(403).json({ message: 'Trip planning is available only to user accounts' });
        }
        next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Unable to verify account access' });
    }
};

module.exports = { protect, adminOnly, userOnly };
