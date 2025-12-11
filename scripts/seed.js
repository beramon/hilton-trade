require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/database');

// Import models
const Category = require('../models/Category');
const Product = require('../models/Product');
const AccountingAccount = require('../models/AccountingAccount');
const FiscalPeriod = require('../models/FiscalPeriod');
const ExchangeRate = require('../models/ExchangeRate');

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('🧹 Cleaning existing data...');
    await Category.deleteMany({});
    await Product.deleteMany({});
    await AccountingAccount.deleteMany({});
    await FiscalPeriod.deleteMany({});
    await ExchangeRate.deleteMany({});

    console.log('📦 Seeding categories...');
    const categories = await Category.insertMany([
      { name: 'Paper', discount: 0 },
      { name: 'Cardboard', discount: 0 },
      { name: 'Packaging', discount: 0 },
      { name: 'Accessories', discount: 0 }
    ]);

    const categoryMap = {};
    categories.forEach(cat => {
      categoryMap[cat.name] = cat._id;
    });

    console.log('📦 Seeding products...');
    await Product.insertMany([
      {
        title: "Kraft Paper Roll",
        price: 24.99,
        currency: "USD",
        category: categoryMap['Paper'],
        categoryName: 'Paper',
        image: "https://images.unsplash.com/photo-1606103920295-9a091573f160?w=500&q=80",
        quantity: 50,
        shortDescription: "High-quality kraft paper for all packaging needs",
        fullDescription: "Our premium kraft paper roll is perfect for wrapping, crafting, and packaging. Made from 100% recycled materials, this eco-friendly option provides excellent strength and durability. Ideal for businesses and personal use alike.",
        reviews: []
      },
      {
        title: "Corrugated Cardboard Box",
        price: 18750,
        currency: "UZS",
        category: categoryMap['Cardboard'],
        categoryName: 'Cardboard',
        image: "https://images.unsplash.com/photo-1589400376663-66952e50821c?w=500&q=80",
        quantity: 100,
        shortDescription: "Durable shipping boxes for safe transport",
        fullDescription: "These corrugated cardboard boxes are designed for maximum protection during shipping. Available in various sizes, they feature double-wall construction for extra strength and can handle heavy loads with ease.",
        reviews: []
      },
      {
        title: "Recycled Cardboard Sheets",
        price: 15.00,
        currency: "USD",
        category: categoryMap['Cardboard'],
        categoryName: 'Cardboard',
        image: "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=500&q=80",
        quantity: 30,
        shortDescription: "Eco-friendly cardboard sheets for crafts",
        fullDescription: "Made from 100% recycled materials, these versatile cardboard sheets are perfect for arts, crafts, and DIY projects. They're sturdy enough for structural projects yet easy to cut and shape for creative applications.",
        reviews: []
      },
      {
        title: "Premium Cardstock",
        price: 162375,
        currency: "UZS",
        category: categoryMap['Paper'],
        categoryName: 'Paper',
        image: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=500&q=80",
        quantity: 75,
        shortDescription: "Professional-grade cardstock for printing",
        fullDescription: "Our premium cardstock is perfect for business cards, invitations, and professional printing projects. With a smooth finish and excellent ink absorption, it delivers professional results every time.",
        reviews: []
      },
      {
        title: "Packaging Tape",
        price: 3.99,
        currency: "USD",
        category: categoryMap['Accessories'],
        categoryName: 'Accessories',
        image: "https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=500&q=80",
        quantity: 200,
        shortDescription: "Strong adhesive tape for secure packaging",
        fullDescription: "This heavy-duty packaging tape features a strong adhesive that bonds securely to cardboard and other surfaces. It's resistant to splitting and provides reliable sealing for all your shipping needs.",
        reviews: []
      },
      {
        title: "Shipping Tubes",
        price: 74375,
        currency: "UZS",
        category: categoryMap['Packaging'],
        categoryName: 'Packaging',
        image: "https://images.unsplash.com/photo-1585644198527-047334488813?w=500&q=80",
        quantity: 40,
        shortDescription: "Protective tubes for posters and documents",
        fullDescription: "These sturdy shipping tubes are ideal for mailing posters, blueprints, and important documents. Constructed from durable cardboard with secure end caps, they protect your items from bending and damage during shipping.",
        reviews: []
      }
    ]);

    console.log('📦 Seeding accounting accounts (IFRS IAS 1)...');
    await AccountingAccount.insertMany([
      // Assets (IFRS IAS 1)
      { code: '1000', name: 'Cash', type: 'asset', subtype: 'current', balance: 0, currency: 'USD' },
      { code: '1100', name: 'Accounts Receivable', type: 'asset', subtype: 'current', balance: 0, currency: 'USD' },
      { code: '1200', name: 'Inventory', type: 'asset', subtype: 'current', balance: 0, currency: 'USD' },
      { code: '1500', name: 'Equipment', type: 'asset', subtype: 'noncurrent', balance: 0, currency: 'USD' },
      // Liabilities (IFRS IAS 1)
      { code: '2000', name: 'Accounts Payable', type: 'liability', subtype: 'current', balance: 0, currency: 'USD' },
      { code: '2100', name: 'Salaries Payable', type: 'liability', subtype: 'current', balance: 0, currency: 'USD' },
      // Equity (IFRS IAS 1)
      { code: '3000', name: 'Share Capital', type: 'equity', subtype: 'capital', balance: 0, currency: 'USD' },
      { code: '3100', name: 'Retained Earnings', type: 'equity', subtype: 'retained', balance: 0, currency: 'USD' },
      // Revenue (IFRS 15)
      { code: '4000', name: 'Sales Revenue', type: 'revenue', subtype: 'operating', balance: 0, currency: 'USD' },
      { code: '4100', name: 'Service Revenue', type: 'revenue', subtype: 'operating', balance: 0, currency: 'USD' },
      // Expenses (IFRS IAS 1)
      { code: '5000', name: 'Cost of Goods Sold', type: 'expense', subtype: 'operating', balance: 0, currency: 'USD' },
      { code: '5100', name: 'Salaries Expense', type: 'expense', subtype: 'operating', balance: 0, currency: 'USD' },
      { code: '5200', name: 'Rent Expense', type: 'expense', subtype: 'operating', balance: 0, currency: 'USD' },
      { code: '5300', name: 'Utilities Expense', type: 'expense', subtype: 'operating', balance: 0, currency: 'USD' }
    ]);

    console.log('📦 Seeding fiscal period...');
    await FiscalPeriod.create({
      currentYear: new Date().getFullYear(),
      startDate: new Date(new Date().getFullYear(), 0, 1),
      endDate: new Date(new Date().getFullYear(), 11, 31),
      isSingleton: true
    });

    console.log('📦 Seeding exchange rate...');
    await ExchangeRate.create({
      USD_TO_UZS: 12500,
      lastUpdated: new Date(),
      source: 'cbu.uz',
      isSingleton: true
    });

    console.log('✅ Database seeded successfully!');
    console.log('📊 Summary:');
    console.log(`   - ${categories.length} categories`);
    console.log(`   - 6 products`);
    console.log(`   - 14 accounting accounts`);
    console.log(`   - 1 fiscal period`);
    console.log(`   - 1 exchange rate`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
