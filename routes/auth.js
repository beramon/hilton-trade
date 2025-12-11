const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config/config');
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');

// Helper function to generate tokens
const generateTokens = (user) => {
    const payload = {
        id: user._id,
        email: user.email,
        isAdmin: user.isAdmin,
        isWorker: user.isWorker,
        department: user.department
    };

    const accessToken = jwt.sign(payload, config.JWT_SECRET, {
        expiresIn: config.JWT_EXPIRES_IN
    });

    const refreshToken = jwt.sign(payload, config.JWT_SECRET, {
        expiresIn: config.JWT_REFRESH_EXPIRES_IN
    });

    return { accessToken, refreshToken };
};

// Register endpoint
router.post('/register', async (req, res) => {
    try {
        const { fullName, email, phone, passportSeries, password, department } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Check if user is admin (special admin password is "admin123")
        const isAdmin = password === 'admin123';
        const isWorker = department ? true : false;

        const newUser = await User.create({
            fullName,
            email,
            phone,
            passportSeries,
            password,
            isAdmin,
            isWorker,
            department: department || null,
            blocked: false
        });

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(newUser);

        // Remove password from response
        const userResponse = newUser.toObject();
        delete userResponse.password;

        console.log('User registered:', userResponse);

        res.status(201).json({
            message: 'Registration successful',
            user: userResponse,
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { identifier, password } = req.body;

        const user = await User.findOne({
            $or: [{ email: identifier }, { phone: identifier }]
        }).select('+password');

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        if (user.blocked) {
            return res.status(403).json({ message: 'Account is blocked' });
        }

        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const { accessToken, refreshToken } = generateTokens(user);

        const userResponse = user.toObject();
        delete userResponse.password;

        console.log('User logged in:', userResponse.email);

        res.json({
            message: 'Login successful',
            user: userResponse,
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// Refresh token endpoint
router.post('/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({ message: 'Refresh token required' });
        }

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user || user.blocked) {
            return res.status(401).json({ message: 'Invalid refresh token' });
        }

        const tokens = generateTokens(user);

        res.json({
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(401).json({ message: 'Invalid refresh token' });
    }
});

// Get current user endpoint
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Logout endpoint
router.post('/logout', authenticateToken, (req, res) => {
    res.json({ message: 'Logged out successfully' });
});

module.exports = router;
