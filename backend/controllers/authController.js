const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const isValidEmail = (email) => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Register a new user
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (typeof name !== 'string' || name.trim().length < 2 || !isValidEmail(email) || typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({ message: 'Name, a valid email, and a password of at least 8 characters are required' });
        }

        // Check if user exists
        const [existingUsers] = await db.execute('SELECT * FROM Users WHERE email = ?', [email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert user
        const [result] = await db.execute(
            'INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)',
            [name.trim(), email.trim().toLowerCase(), hashedPassword]
        );

        res.status(201).json({ message: 'User registered successfully', userId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error during registration' });
    }
};

// Login user
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!isValidEmail(email) || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'A valid email and password are required' });
        }

        // Find user
        const [users] = await db.execute('SELECT * FROM Users WHERE email = ?', [email.trim().toLowerCase()]);
        if (users.length === 0) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const user = users[0];

        // Check password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role || 'user' },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Logged in successfully',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role || 'user'
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error during login' });
    }
};

// Request a password reset without revealing whether an account exists.
const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please provide a valid email address' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const [users] = await db.execute('SELECT id FROM Users WHERE email = ?', [normalizedEmail]);
        if (users.length > 0) {
            const rawToken = crypto.randomBytes(32).toString('hex');
            const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
            await db.execute(
                'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
                [users[0].id, tokenHash]
            );
            // A mail provider can consume the token hash flow when configured.
            console.log(`Password reset requested for user ${users[0].id}`);
        }

        return res.json({ message: 'If an account exists for that email, reset instructions will be sent.' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Unable to process password reset request' });
    }
};

module.exports = {
    registerUser,
    loginUser,
    requestPasswordReset
};
