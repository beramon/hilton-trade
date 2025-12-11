require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('./config/config');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { authenticateToken, requireAdmin, requireWorker } = require('./middleware/auth');
const { connectDB } = require('./config/database');

// Import Mongoose models
const User = require('./models/User');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Order = require('./models/Order');
const Payment = require('./models/Payment');
const Cart = require('./models/Cart');
const UserPreference = require('./models/UserPreference');
const StockHistory = require('./models/StockHistory');
const AccountingAccount = require('./models/AccountingAccount');
const AccountingJournalEntry = require('./models/AccountingJournalEntry');
const AccountingTransaction = require('./models/AccountingTransaction');
const AccountingExpense = require('./models/AccountingExpense');
const FiscalPeriod = require('./models/FiscalPeriod');
const ExchangeRate = require('./models/ExchangeRate');

// Import route modules
const authRoutes = require('./routes/auth');
const cartRoutes = require('./routes/cart');
const preferencesRoutes = require('./routes/preferences');
const stockHistoryRoutes = require('./routes/stockHistory');

const app = express();
const PORT = config.PORT;

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

// Middleware
app.use(cors({
    origin: config.CORS_ORIGIN,
    credentials: true
}));
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

// ==================== DATABASE CONNECTION ====================
connectDB();

// ==================== HELPER FUNCTIONS ====================

// Helper function to generate JWT tokens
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

// Currency conversion helper
const convertPrice = async (price, fromCurrency, toCurrency) => {
    if (fromCurrency === toCurrency) return price;

    const exchangeRateDoc = await ExchangeRate.findOne({ isSingleton: true });
    const rate = exchangeRateDoc ? exchangeRateDoc.USD_TO_UZS : config.DEFAULT_USD_TO_UZS;

    if (fromCurrency === 'USD' && toCurrency === 'UZS') {
        return price * rate;
    } else if (fromCurrency === 'UZS' && toCurrency === 'USD') {
        return price / rate;
    }
    return price;
};

// Update exchange rate from CBU API
const updateExchangeRate = async () => {
    try {
        const response = await fetch(config.EXCHANGE_RATE_API);
        const data = await response.json();
        if (data && data.length > 0) {
            const latestRate = data[data.length - 1];
            const rate = parseFloat(latestRate.Rate);

            await ExchangeRate.findOneAndUpdate(
                { isSingleton: true },
                {
                    USD_TO_UZS: rate,
                    lastUpdated: new Date()
                },
                { upsert: true }
            );

            console.log(`Exchange rate updated: 1 USD = ${rate} UZS`);
        }
    } catch (error) {
        console.error('Failed to fetch exchange rate:', error);
    }
};

// Initialize exchange rate
(async () => {
    try {
        await updateExchangeRate();
    } catch (error) {
        console.error('Initial exchange rate update failed:', error);
    }
})();

// Schedule periodic updates (every 24 hours)
setInterval(async () => {
    try {
        await updateExchangeRate();
    } catch (error) {
        console.error('Scheduled exchange rate update failed:', error);
    }
}, 24 * 60 * 60 * 1000);

// ==================== MOUNT ROUTE MODULES ====================
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/preferences', preferencesRoutes);
app.use('/api/stock-history', stockHistoryRoutes);

// ==================== PRODUCT ROUTES ====================

// GET all products
app.get('/api/products', async (req, res) => {
    try {
        const requestedCurrency = req.query.currency;
        const raw = req.query.raw === 'true';

        const products = await Product.find({ isActive: true })
            .populate('category', 'name discount')
            .sort({ createdAt: -1 });

        if (raw) {
            return res.json(products);
        }

        if (requestedCurrency) {
            const productsWithConvertedPrices = await Promise.all(
                products.map(async (product) => {
                    const convertedPrice = await convertPrice(
                        product.price,
                        product.currency,
                        requestedCurrency
                    );
                    return {
                        ...product.toObject(),
                        id: product._id,
                        category: product.categoryName,
                        displayPrice: convertedPrice,
                        displayCurrency: requestedCurrency,
                        originalPrice: product.price,
                        originalCurrency: product.currency
                    };
                })
            );
            return res.json(productsWithConvertedPrices);
        }

        const productsResponse = products.map(p => ({
            ...p.toObject(),
            id: p._id,
            category: p.categoryName
        }));
        res.json(productsResponse);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new product
app.post('/api/products', async (req, res) => {
    try {
        const { id, title, price, currency, category, image, quantity, shortDescription, fullDescription } = req.body;

        if (!title || !price || !category || !image) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const categoryDoc = await Category.findOne({ name: category });
        if (!categoryDoc) {
            return res.status(400).json({ message: 'Invalid category' });
        }

        const newProduct = await Product.create({
            title,
            price: parseFloat(price),
            currency: currency || 'USD',
            category: categoryDoc._id,
            categoryName: categoryDoc.name,
            image,
            quantity: quantity || 0,
            shortDescription: shortDescription || '',
            fullDescription: fullDescription || '',
            reviews: []
        });

        console.log('Product added:', newProduct);
        res.status(201).json({
            message: 'Product added successfully',
            product: { ...newProduct.toObject(), id: newProduct._id, category: newProduct.categoryName }
        });
    } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST product review
app.post('/api/products/:id/reviews', async (req, res) => {
    try {
        const { author, comment, rating } = req.body;

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        const newReview = {
            author,
            comment,
            rating: rating || 5,
            date: new Date()
        };

        product.reviews.push(newReview);
        await product.save();

        console.log('Review added to product:', req.params.id);
        res.status(201).json({ message: 'Review added successfully', review: newReview });
    } catch (error) {
        console.error('Error adding review:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT update product
app.put('/api/products/:id', async (req, res) => {
    try {
        const { title, price, currency, category, image, quantity, shortDescription, fullDescription } = req.body;

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        let categoryDoc = null;
        if (category && category !== product.categoryName) {
            categoryDoc = await Category.findOne({ name: category });
            if (!categoryDoc) {
                return res.status(400).json({ message: 'Invalid category' });
            }
        }

        product.title = title;
        product.price = parseFloat(price);
        product.currency = currency || product.currency;
        if (categoryDoc) {
            product.category = categoryDoc._id;
            product.categoryName = categoryDoc.name;
        }
        product.image = image;
        product.quantity = parseInt(quantity) || 0;
        product.shortDescription = shortDescription || product.shortDescription;
        product.fullDescription = fullDescription || product.fullDescription;

        await product.save();

        console.log('Product updated:', product);
        res.json({
            message: 'Product updated successfully',
            product: { ...product.toObject(), id: product._id, category: product.categoryName }
        });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE product
app.delete('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        console.log('Product deleted:', req.params.id);
        res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== CATEGORY ROUTES ====================

// GET all categories
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.find({ isActive: true }).sort({ name: 1 });
        const categoriesResponse = categories.map(c => ({
            id: c._id,
            name: c.name,
            discount: c.discount
        }));
        res.json(categoriesResponse);
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new category
app.post('/api/categories', async (req, res) => {
    try {
        const newCategory = await Category.create({
            name: req.body.name,
            discount: req.body.discount || 0
        });
        res.status(201).json({ id: newCategory._id, ...newCategory.toObject() });
    } catch (error) {
        console.error('Error creating category:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PATCH update category
app.patch('/api/categories/:id', async (req, res) => {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        await Product.updateMany(
            { category: category._id },
            { categoryName: category.name }
        );

        res.json({ id: category._id, ...category.toObject() });
    } catch (error) {
        console.error('Error updating category:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE category
app.delete('/api/categories/:id', async (req, res) => {
    try {
        const productCount = await Product.countDocuments({ category: req.params.id });
        if (productCount > 0) {
            return res.status(400).json({
                message: 'Cannot delete category with existing products'
            });
        }

        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json({ message: 'Category deleted' });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ORDER ROUTES ====================

// GET all orders
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('userId', 'fullName email')
            .sort({ createdAt: -1 });

        const ordersResponse = orders.map(o => ({
            ...o.toObject(),
            id: o._id
        }));
        res.json(ordersResponse);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new order
app.post('/api/orders', async (req, res) => {
    try {
        const newOrder = await Order.create({
            ...req.body,
            status: 'pending',
            paymentApproved: false
        });

        console.log('Order created:', newOrder);
        res.status(201).json({ ...newOrder.toObject(), id: newOrder._id });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PATCH update order
app.patch('/api/orders/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json({ ...order.toObject(), id: order._id });
    } catch (error) {
        console.error('Error updating order:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== PAYMENT ROUTES ====================

// GET all payments
app.get('/api/payments', async (req, res) => {
    try {
        const payments = await Payment.find()
            .populate('orderId')
            .populate('userId', 'fullName email')
            .sort({ createdAt: -1 });

        const paymentsResponse = payments.map(p => ({
            ...p.toObject(),
            id: p._id
        }));
        res.json(paymentsResponse);
    } catch (error) {
        console.error('Error fetching payments:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new payment
app.post('/api/payments', async (req, res) => {
    try {
        const newPayment = await Payment.create({
            ...req.body,
            status: 'pending'
        });

        console.log('Payment created:', newPayment);
        res.status(201).json({ ...newPayment.toObject(), id: newPayment._id });
    } catch (error) {
        console.error('Error creating payment:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PATCH update payment (with approval logic)
app.patch('/api/payments/:id', async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id);
        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        Object.assign(payment, req.body);

        if (req.body.reviewedBy) {
            payment.reviewedAt = new Date();
        }

        await payment.save();

        console.log('Payment updated:', payment);

        // Handle payment approval
        if (req.body.status === 'approved' && payment.orderId) {
            const order = await Order.findById(payment.orderId);
            if (order) {
                order.paymentApproved = true;
                if (order.status === 'pending') {
                    order.status = 'processing';
                }
                await order.save();

                // Update product quantities and create stock history
                for (const item of order.items) {
                    const product = await Product.findById(item.productId);
                    if (product) {
                        const oldStock = product.quantity;
                        product.quantity = Math.max(0, product.quantity - item.quantity);
                        await product.save();

                        await StockHistory.create({
                            productId: product._id,
                            productTitle: product.title,
                            userId: order.userId,
                            userEmail: order.customerEmail,
                            type: 'sale',
                            quantity: item.quantity,
                            oldStock: oldStock,
                            newStock: product.quantity,
                            reason: `Sale - Order #${order._id}`
                        });
                    }
                }

                // Create accounting transaction
                const amountUSD = order.currency === 'USD'
                    ? order.totalAmount
                    : await convertPrice(order.totalAmount, order.currency, 'USD');

                const transaction = await AccountingTransaction.create({
                    type: 'sale',
                    orderId: order._id,
                    customerEmail: order.customerEmail,
                    items: order.items,
                    totalAmount: order.totalAmount,
                    currency: order.currency,
                    paymentMethod: payment.paymentMethod || 'bank_transfer',
                    date: new Date(),
                    recognitionStatus: 'recognized',
                    fiscalYear: new Date().getFullYear()
                });

                // Create journal entry
                const cashAccount = await AccountingAccount.findOne({ code: '1000' });
                const revenueAccount = await AccountingAccount.findOne({ code: '4000' });

                if (cashAccount && revenueAccount) {
                    await AccountingJournalEntry.create({
                        date: new Date(),
                        description: `Sales transaction - Order #${order._id}`,
                        entries: [
                            {
                                accountId: cashAccount._id,
                                accountCode: cashAccount.code,
                                accountName: cashAccount.name,
                                type: 'debit',
                                amount: amountUSD
                            },
                            {
                                accountId: revenueAccount._id,
                                accountCode: revenueAccount.code,
                                accountName: revenueAccount.name,
                                type: 'credit',
                                amount: amountUSD
                            }
                        ],
                        totalDebits: amountUSD,
                        totalCredits: amountUSD,
                        relatedTransactionId: transaction._id,
                        fiscalYear: new Date().getFullYear()
                    });

                    cashAccount.balance += amountUSD;
                    await cashAccount.save();

                    revenueAccount.balance += amountUSD;
                    await revenueAccount.save();
                }

                console.log('Order approved and accounting entries created:', order._id);
            }
        }

        // Handle payment rejection
        if (req.body.status === 'rejected' && payment.orderId) {
            const order = await Order.findById(payment.orderId);
            if (order) {
                order.paymentApproved = false;
                order.status = 'cancelled';
                await order.save();
                console.log('Order rejected and cancelled:', order._id);
            }
        }

        res.json({ ...payment.toObject(), id: payment._id });
    } catch (error) {
        console.error('Error updating payment:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== USER & WORKER ROUTES ====================

// GET all users
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find().select('-password');
        const usersResponse = users.map(u => ({
            ...u.toObject(),
            id: u._id
        }));
        res.json(usersResponse);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PATCH update user
app.patch('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ ...user.toObject(), id: user._id });
    } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE user
app.delete('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET all workers
app.get('/api/workers', async (req, res) => {
    try {
        const workers = await User.find({ isWorker: true }).select('-password');
        const workersResponse = workers.map(w => ({
            ...w.toObject(),
            id: w._id
        }));
        res.json(workersResponse);
    } catch (error) {
        console.error('Error fetching workers:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new worker
app.post('/api/workers', async (req, res) => {
    try {
        const { fullName, email, phone, passportSeries, password, department } = req.body;

        if (!fullName || !email || !password || !department) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email already exists' });
        }

        const newWorker = await User.create({
            fullName,
            email,
            phone,
            passportSeries,
            password,
            isWorker: true,
            isAdmin: false,
            department,
            blocked: false
        });

        const workerResponse = newWorker.toObject();
        delete workerResponse.password;

        console.log('Worker created:', workerResponse);
        res.status(201).json({ ...workerResponse, id: newWorker._id });
    } catch (error) {
        console.error('Error creating worker:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== EXCHANGE RATE ROUTE ====================

app.get('/api/exchange-rate', async (req, res) => {
    try {
        const exchangeRate = await ExchangeRate.findOne({ isSingleton: true });
        if (!exchangeRate) {
            return res.json({
                USD_TO_UZS: config.DEFAULT_USD_TO_UZS,
                lastUpdated: new Date().toISOString()
            });
        }
        res.json(exchangeRate);
    } catch (error) {
        console.error('Error fetching exchange rate:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ANALYTICS ROUTES ====================

app.get('/api/analytics', async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments();
        const totalRevenue = await Order.aggregate([
            { $match: { status: { $ne: 'cancelled' } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const pendingPayments = await Payment.countDocuments({ status: 'pending' });
        const products = await Product.find();
        const lowStockProducts = products.filter(p => p.quantity > 0 && p.quantity <= 10);

        const recentOrders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('userId', 'fullName email');

        res.json({
            totalOrders,
            totalRevenue: totalRevenue.length > 0 ? totalRevenue[0].total : 0,
            pendingPayments,
            lowStockCount: lowStockProducts.length,
            recentOrders: recentOrders.map(o => ({ ...o.toObject(), id: o._id }))
        });
    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ACCOUNTING ROUTES ====================

// GET accounting accounts
app.get('/api/accounting/accounts', async (req, res) => {
    try {
        const accounts = await AccountingAccount.find({ isActive: true });
        res.json(accounts.map(a => ({ ...a.toObject(), id: a._id })));
    } catch (error) {
        console.error('Error fetching accounts:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST new expense
app.post('/api/accounting/expenses', async (req, res) => {
    try {
        const { description, amount, currency, category, date, paymentMethod } = req.body;

        if (!description || !amount || !category) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const expense = await AccountingExpense.create({
            description,
            amount: parseFloat(amount),
            currency: currency || 'USD',
            category,
            date: date || new Date(),
            paymentMethod,
            fiscalYear: new Date().getFullYear()
        });

        // Convert to USD if needed
        const amountUSD = currency === 'USD'
            ? amount
            : await convertPrice(amount, currency, 'USD');

        // Determine expense account
        const accountCodeMap = {
            'salaries': '5100',
            'rent': '5200',
            'utilities': '5300',
            'cogs': '5000'
        };
        const expenseAccountCode = accountCodeMap[category] || '5000';

        const cashAccount = await AccountingAccount.findOne({ code: '1000' });
        const expenseAccount = await AccountingAccount.findOne({ code: expenseAccountCode });

        if (cashAccount && expenseAccount) {
            const journalEntry = await AccountingJournalEntry.create({
                date: date || new Date(),
                description: `Expense: ${description}`,
                entries: [
                    {
                        accountId: expenseAccount._id,
                        accountCode: expenseAccount.code,
                        accountName: expenseAccount.name,
                        type: 'debit',
                        amount: amountUSD
                    },
                    {
                        accountId: cashAccount._id,
                        accountCode: cashAccount.code,
                        accountName: cashAccount.name,
                        type: 'credit',
                        amount: amountUSD
                    }
                ],
                totalDebits: amountUSD,
                totalCredits: amountUSD,
                relatedExpenseId: expense._id,
                fiscalYear: new Date().getFullYear()
            });

            expense.journalEntryId = journalEntry._id;
            await expense.save();

            cashAccount.balance -= amountUSD;
            await cashAccount.save();

            expenseAccount.balance += amountUSD;
            await expenseAccount.save();
        }

        res.status(201).json({
            message: 'Expense recorded successfully',
            expense: { ...expense.toObject(), id: expense._id }
        });
    } catch (error) {
        console.error('Error creating expense:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET expenses
app.get('/api/accounting/expenses', async (req, res) => {
    try {
        const { startDate, endDate, category } = req.query;

        let query = {};
        if (startDate) query.date = { $gte: new Date(startDate) };
        if (endDate) query.date = { ...query.date, $lte: new Date(endDate) };
        if (category) query.category = category;

        const expenses = await AccountingExpense.find(query).sort({ date: -1 });
        res.json(expenses.map(e => ({ ...e.toObject(), id: e._id })));
    } catch (error) {
        console.error('Error fetching expenses:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET trial balance
app.get('/api/accounting/trial-balance', async (req, res) => {
    try {
        const accounts = await AccountingAccount.find({ isActive: true });

        const trialBalance = accounts.map(account => ({
            code: account.code,
            name: account.name,
            type: account.type,
            debit: ['asset', 'expense'].includes(account.type) && account.balance > 0 ? account.balance : 0,
            credit: ['liability', 'equity', 'revenue'].includes(account.type) && account.balance > 0 ? account.balance : 0
        }));

        const totalDebits = trialBalance.reduce((sum, acc) => sum + acc.debit, 0);
        const totalCredits = trialBalance.reduce((sum, acc) => sum + acc.credit, 0);

        res.json({
            accounts: trialBalance,
            totalDebits,
            totalCredits,
            balanced: Math.abs(totalDebits - totalCredits) < 0.01
        });
    } catch (error) {
        console.error('Error generating trial balance:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET income statement
app.get('/api/accounting/income-statement', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const fiscalPeriod = await FiscalPeriod.findOne({ isSingleton: true });
        const start = startDate ? new Date(startDate) : new Date(fiscalPeriod.startDate);
        const end = endDate ? new Date(endDate) : new Date(fiscalPeriod.endDate);

        const revenues = await AccountingAccount.find({ type: 'revenue', isActive: true });
        const expenses = await AccountingAccount.find({ type: 'expense', isActive: true });

        const totalRevenue = revenues.reduce((sum, acc) => sum + acc.balance, 0);
        const totalExpenses = expenses.reduce((sum, acc) => sum + acc.balance, 0);
        const netIncome = totalRevenue - totalExpenses;

        res.json({
            period: { startDate: start, endDate: end },
            revenues: revenues.map(r => ({ code: r.code, name: r.name, amount: r.balance })),
            totalRevenue,
            expenses: expenses.map(e => ({ code: e.code, name: e.name, amount: e.balance })),
            totalExpenses,
            netIncome
        });
    } catch (error) {
        console.error('Error generating income statement:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET balance sheet
app.get('/api/accounting/balance-sheet', async (req, res) => {
    try {
        const assets = await AccountingAccount.find({ type: 'asset', isActive: true });
        const liabilities = await AccountingAccount.find({ type: 'liability', isActive: true });
        const equity = await AccountingAccount.find({ type: 'equity', isActive: true });

        const totalAssets = assets.reduce((sum, acc) => sum + acc.balance, 0);
        const totalLiabilities = liabilities.reduce((sum, acc) => sum + acc.balance, 0);
        const totalEquity = equity.reduce((sum, acc) => sum + acc.balance, 0);

        res.json({
            assets: assets.map(a => ({ code: a.code, name: a.name, subtype: a.subtype, amount: a.balance })),
            totalAssets,
            liabilities: liabilities.map(l => ({ code: l.code, name: l.name, subtype: l.subtype, amount: l.balance })),
            totalLiabilities,
            equity: equity.map(e => ({ code: e.code, name: e.name, subtype: e.subtype, amount: e.balance })),
            totalEquity,
            totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
            balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01
        });
    } catch (error) {
        console.error('Error generating balance sheet:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== AI CHAT ROUTE ====================

app.post('/api/ai-chat', async (req, res) => {
    try {
        const { message, conversationHistory } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Xabar yuborilmadi' });
        }

        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const products = await Product.find({ isActive: true }).limit(10);
        const categories = await Category.find({ isActive: true });

        const systemPrompt = `Siz HILTON TRADE kompaniyasining AI yordamchisisiz.

Kompaniya haqida:
- Qog'oz, karton va qadoqlash materiallarini sotamiz
- Kategoriyalar: ${categories.map(c => c.name).join(', ')}

Mavjud mahsulotlar:
${products.map(p => `- ${p.title}: ${p.price} ${p.currency}`).join('\n')}

Vazifangiz:
- Mijozlarga mahsulotlar haqida ma'lumot berish
- Buyurtma berish jarayonida yordam berish
- Do'stona va professional muloqot qilish
- Uzbek tilida javob berish

Foydalanuvchi xabari: ${message}`;

        let fullPrompt = systemPrompt;
        if (conversationHistory && conversationHistory.length > 0) {
            fullPrompt += '\n\nOldingi suhbat:\n' +
                conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n');
        }

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = response.text();

        res.json({
            response: text,
            conversationId: Date.now().toString()
        });
    } catch (error) {
        console.error('AI chat error:', error);
        res.status(500).json({
            error: 'AI xizmati bilan muammo yuz berdi',
            fallback: '⚠️ Uzr, hozirda javob berolmayapman. Iltimos, keyinroq qayta urinib ko\'ring.'
        });
    }
});

// ==================== SERVER STARTUP ====================

app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`📍 Environment: ${config.NODE_ENV}`);
    console.log(`🌐 CORS origin: ${config.CORS_ORIGIN}`);
});
