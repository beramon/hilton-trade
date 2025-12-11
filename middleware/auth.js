const jwt = require('jsonwebtoken');
const config = require('../config/config');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    // Get token from header or cookie
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    const cookieToken = req.cookies?.accessToken;

    const finalToken = token || cookieToken;

    if (!finalToken) {
        return res.status(401).json({ message: 'Access token required' });
    }

    try {
        const decoded = jwt.verify(finalToken, config.JWT_SECRET);
        req.user = decoded; // { id, email, isAdmin, isWorker, department }
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired' });
        }
        return res.status(403).json({ message: 'Invalid token' });
    }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
    if (!req.user || !req.user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
};

// Middleware to check if user is worker
const requireWorker = (req, res, next) => {
    if (!req.user || !req.user.isWorker) {
        return res.status(403).json({ message: 'Worker access required' });
    }
    next();
};

// Middleware to check specific department
const requireDepartment = (department) => {
    return (req, res, next) => {
        if (!req.user || !req.user.isWorker || req.user.department !== department) {
            return res.status(403).json({ message: `${department} department access required` });
        }
        next();
    };
};

module.exports = {
    authenticateToken,
    requireAdmin,
    requireWorker,
    requireDepartment
};
