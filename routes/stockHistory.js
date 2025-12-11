const express = require('express');
const router = express.Router();
const { authenticateToken, requireWorker } = require('../middleware/auth');
const StockHistory = require('../models/StockHistory');
const Product = require('../models/Product');

// Get stock history
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { productId, limit = 50, offset = 0, startDate, endDate } = req.query;

        let query = {};

        if (productId) {
            query.productId = productId;
        }

        if (startDate) {
            query.createdAt = { $gte: new Date(startDate) };
        }
        if (endDate) {
            query.createdAt = { ...query.createdAt, $lte: new Date(endDate) };
        }

        const total = await StockHistory.countDocuments(query);
        const history = await StockHistory.find(query)
            .sort({ createdAt: -1 })
            .skip(parseInt(offset))
            .limit(parseInt(limit))
            .populate('productId', 'title')
            .populate('userId', 'fullName email');

        res.json({
            history: history.map(h => ({ ...h.toObject(), id: h._id })),
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: parseInt(offset) + parseInt(limit) < total
            }
        });
    } catch (error) {
        console.error('Error fetching stock history:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get recent stock history (last 50 entries)
router.get('/recent', authenticateToken, async (req, res) => {
    try {
        const { limit = 50 } = req.query;
        const recent = await StockHistory.find()
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate('productId', 'title')
            .populate('userId', 'fullName email');

        res.json(recent.map(h => ({ ...h.toObject(), id: h._id })));
    } catch (error) {
        console.error('Error fetching recent stock history:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get stock history for a specific product
router.get('/product/:productId', authenticateToken, async (req, res) => {
    try {
        const { productId } = req.params;
        const { limit = 50, offset = 0 } = req.query;

        const total = await StockHistory.countDocuments({ productId });
        const productHistory = await StockHistory.find({ productId })
            .sort({ createdAt: -1 })
            .skip(parseInt(offset))
            .limit(parseInt(limit))
            .populate('userId', 'fullName email');

        res.json({
            history: productHistory.map(h => ({ ...h.toObject(), id: h._id })),
            pagination: {
                total,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: parseInt(offset) + parseInt(limit) < total
            }
        });
    } catch (error) {
        console.error('Error fetching product stock history:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Add stock history entry (warehouse workers only)
router.post('/', authenticateToken, requireWorker, async (req, res) => {
    try {
        const { productId, type, quantity, oldStock, newStock, reason } = req.body;

        if (!productId || !type || quantity === undefined || oldStock === undefined || newStock === undefined || !reason) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        if (!['add', 'remove'].includes(type)) {
            return res.status(400).json({ message: 'Type must be "add" or "remove"' });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        const newEntry = await StockHistory.create({
            productId,
            productTitle: product.title,
            userId: req.user.id,
            userEmail: req.user.email,
            type,
            quantity: parseInt(quantity),
            oldStock: parseInt(oldStock),
            newStock: parseInt(newStock),
            reason
        });

        console.log('Stock history entry created:', newEntry);

        res.status(201).json({
            message: 'Stock history entry created',
            entry: { ...newEntry.toObject(), id: newEntry._id }
        });
    } catch (error) {
        console.error('Error creating stock history entry:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete stock history entry (admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        if (!req.user.isAdmin) {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const entry = await StockHistory.findByIdAndDelete(req.params.id);

        if (!entry) {
            return res.status(404).json({ message: 'Stock history entry not found' });
        }

        res.json({ message: 'Stock history entry deleted' });
    } catch (error) {
        console.error('Error deleting stock history entry:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get stock history statistics
router.get('/stats/:productId', authenticateToken, async (req, res) => {
    try {
        const { productId } = req.params;

        const stats = await StockHistory.aggregate([
            { $match: { productId: require('mongoose').Types.ObjectId(productId) } },
            {
                $group: {
                    _id: '$type',
                    totalQuantity: { $sum: '$quantity' },
                    count: { $sum: 1 }
                }
            }
        ]);

        const totalEntries = await StockHistory.countDocuments({ productId });
        const lastUpdate = await StockHistory.findOne({ productId }).sort({ createdAt: -1 });

        const totalAdded = stats.find(s => s._id === 'add')?.totalQuantity || 0;
        const totalRemoved = stats.find(s => s._id === 'remove')?.totalQuantity || 0;

        res.json({
            productId,
            totalEntries,
            totalAdded,
            totalRemoved,
            netChange: totalAdded - totalRemoved,
            lastUpdate: lastUpdate ? lastUpdate.createdAt : null
        });
    } catch (error) {
        console.error('Error fetching stock history stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
