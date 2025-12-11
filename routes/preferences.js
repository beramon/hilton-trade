const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const UserPreference = require('../models/UserPreference');

// Default preferences
const DEFAULT_PREFERENCES = {
    currency: 'USD',
    language: 'uz',
    theme: 'light',
    notifications: true,
    emailNotifications: true
};

// Get user preferences
router.get('/', authenticateToken, async (req, res) => {
    try {
        let preferences = await UserPreference.findOne({ userId: req.user.id });

        if (!preferences) {
            preferences = await UserPreference.create({
                userId: req.user.id,
                ...DEFAULT_PREFERENCES
            });
        }

        res.json(preferences);
    } catch (error) {
        console.error('Error fetching preferences:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Update user preferences
router.patch('/', authenticateToken, async (req, res) => {
    try {
        const { currency, language, theme, notifications, emailNotifications } = req.body;

        // Validation
        const validCurrencies = ['USD', 'UZS'];
        const validLanguages = ['uz', 'en', 'ru'];
        const validThemes = ['light', 'dark'];

        if (currency && !validCurrencies.includes(currency)) {
            return res.status(400).json({ message: 'Invalid currency' });
        }

        if (language && !validLanguages.includes(language)) {
            return res.status(400).json({ message: 'Invalid language' });
        }

        if (theme && !validThemes.includes(theme)) {
            return res.status(400).json({ message: 'Invalid theme' });
        }

        let preferences = await UserPreference.findOne({ userId: req.user.id });

        if (!preferences) {
            preferences = await UserPreference.create({
                userId: req.user.id,
                ...DEFAULT_PREFERENCES,
                ...req.body
            });
        } else {
            if (currency !== undefined) preferences.currency = currency;
            if (language !== undefined) preferences.language = language;
            if (theme !== undefined) preferences.theme = theme;
            if (notifications !== undefined) preferences.notifications = notifications;
            if (emailNotifications !== undefined) preferences.emailNotifications = emailNotifications;

            await preferences.save();
        }

        console.log('Preferences updated:', { userId: req.user.id });
        res.json({ message: 'Preferences updated successfully', preferences });
    } catch (error) {
        console.error('Error updating preferences:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Reset preferences to defaults
router.post('/reset', authenticateToken, async (req, res) => {
    try {
        let preferences = await UserPreference.findOne({ userId: req.user.id });

        if (!preferences) {
            preferences = await UserPreference.create({
                userId: req.user.id,
                ...DEFAULT_PREFERENCES
            });
        } else {
            Object.assign(preferences, DEFAULT_PREFERENCES);
            await preferences.save();
        }

        console.log('Preferences reset:', { userId: req.user.id });
        res.json({ message: 'Preferences reset to defaults', preferences });
    } catch (error) {
        console.error('Error resetting preferences:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
