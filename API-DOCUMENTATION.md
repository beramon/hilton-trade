# HILTON TRADE Backend API Documentation

## 🚀 Yangi API Endpointlar

Backend to'liq yangilandi! Endi barcha ma'lumotlar backend'da saqlanadi va JWT autentifikatsiyasi qo'shildi.

---

## 📋 Table of Contents

1. [Authentication APIs](#authentication-apis)
2. [Shopping Cart APIs](#shopping-cart-apis)
3. [Stock History APIs](#stock-history-apis)
4. [User Preferences APIs](#user-preferences-apis)
5. [Legacy APIs (eski)](#legacy-apis)

---

## 🔐 Authentication APIs

### 1. Register User
**POST** `/api/auth/register`

```json
Request:
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+998901234567",
  "passportSeries": "AA1234567",
  "password": "securepassword",
  "department": "products"  // optional (faqat worker uchun)
}

Response:
{
  "message": "Registration successful",
  "user": {
    "id": 1,
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "+998901234567",
    "isAdmin": false,
    "isWorker": false,
    "department": null
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 2. Login
**POST** `/api/auth/login`

```json
Request:
{
  "identifier": "john@example.com",  // email yoki phone
  "password": "securepassword"
}

Response:
{
  "message": "Login successful",
  "user": { ... },
  "accessToken": "...",
  "refreshToken": "..."
}
```

### 3. Refresh Access Token
**POST** `/api/auth/refresh-token`

```json
Request:
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Response:
{
  "accessToken": "NEW_ACCESS_TOKEN"
}
```

### 4. Get Current User
**GET** `/api/auth/me`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "id": 1,
  "fullName": "John Doe",
  "email": "john@example.com",
  ...
}
```

### 5. Logout
**POST** `/api/auth/logout`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## 🛒 Shopping Cart APIs

Endi savatcha backend'da saqlanadi! Har qanday qurilmadan kirsa - bir xil savatcha ko'rinadi.

### 1. Get User Cart
**GET** `/api/cart`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "quantity": 2
    },
    {
      "productId": 3,
      "quantity": 1
    }
  ],
  "totalItems": 3
}
```

### 2. Add Item to Cart
**POST** `/api/cart/add`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Request:
```json
{
  "productId": 5,
  "quantity": 2
}
```

Response:
```json
{
  "message": "Item added to cart",
  "productId": 5,
  "quantity": 2
}
```

### 3. Update Cart Item
**PUT** `/api/cart/update/:productId`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Request:
```json
{
  "quantity": 5  // yangi miqdor (0 bo'lsa - o'chiriladi)
}
```

### 4. Remove Item from Cart
**DELETE** `/api/cart/remove/:productId`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### 5. Clear Entire Cart
**DELETE** `/api/cart/clear`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### 6. Get Cart Count
**GET** `/api/cart/count`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "count": 3
}
```

### 7. Sync Cart (LocalStorage migration)
**POST** `/api/cart/sync`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Request:
```json
{
  "items": {
    "1": 2,
    "3": 1,
    "5": 3
  }
}
```

---

## 📦 Stock History APIs

Ombor tarixi endi cheksiz saqlanadi!

### 1. Get Stock History
**GET** `/api/stock-history?productId=1&limit=50&offset=0`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Query Parameters:
- `productId` (optional): Mahsulot ID
- `limit` (optional, default: 50): Nechta yozuv qaytarish
- `offset` (optional, default: 0): Qayerdan boshlash
- `startDate` (optional): Boshlanish sanasi (ISO format)
- `endDate` (optional): Tugash sanasi (ISO format)

Response:
```json
{
  "history": [
    {
      "id": 1,
      "productId": 1,
      "userId": 2,
      "userEmail": "warehouse@example.com",
      "type": "add",
      "quantity": 50,
      "oldStock": 100,
      "newStock": 150,
      "reason": "Yangi tovar keldi",
      "createdAt": "2025-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 50,
    "offset": 0,
    "hasMore": true
  }
}
```

### 2. Get Recent Stock History
**GET** `/api/stock-history/recent?limit=50`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### 3. Get Product Stock History
**GET** `/api/stock-history/product/:productId?limit=50&offset=0`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### 4. Add Stock History Entry
**POST** `/api/stock-history`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Request:
```json
{
  "productId": 1,
  "type": "add",  // "add" yoki "remove"
  "quantity": 50,
  "oldStock": 100,
  "newStock": 150,
  "reason": "Yangi tovar keldi"
}
```

### 5. Get Stock History Statistics
**GET** `/api/stock-history/stats/:productId`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "productId": 1,
  "totalEntries": 25,
  "totalAdded": 500,
  "totalRemoved": 200,
  "netChange": 300,
  "lastUpdate": "2025-01-15T10:30:00Z"
}
```

---

## ⚙️ User Preferences APIs

Foydalanuvchi sozlamalari (valyuta, til, tema)

### 1. Get User Preferences
**GET** `/api/preferences`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Response:
```json
{
  "userId": 1,
  "preferences": {
    "currency": "USD",
    "language": "uz",
    "theme": "light",
    "notifications": true,
    "emailNotifications": true
  },
  "updatedAt": "2025-01-15T10:30:00Z"
}
```

### 2. Update Preferences
**PUT** `/api/preferences`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Request:
```json
{
  "currency": "UZS",
  "language": "en",
  "theme": "dark",
  "notifications": false,
  "emailNotifications": true
}
```

Agar faqat bitta field yangilash kerak bo'lsa, faqat uni yuboring:
```json
{
  "currency": "UZS"
}
```

### 3. Update Single Preference
**PATCH** `/api/preferences/:field`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Example: **PATCH** `/api/preferences/currency`

Request:
```json
{
  "value": "UZS"
}
```

Fields: `currency`, `language`, `theme`, `notifications`, `emailNotifications`

### 4. Reset Preferences
**POST** `/api/preferences/reset`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

## 📝 Legacy APIs

Eski API'lar hali ham ishlaydi (moslik uchun):

- `POST /api/register` - Yangi API: `POST /api/auth/register`
- `POST /api/login` - Yangi API: `POST /api/auth/login`
- `GET /api/products`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/orders`
- `POST /api/orders`
- `PATCH /api/orders/:id`
- `GET /api/users`
- `PATCH /api/users/:id`
- `GET /api/workers`
- `POST /api/workers`
- `DELETE /api/workers/:id`
- `GET /api/categories`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `DELETE /api/categories/:id`
- `GET /api/payments`
- `POST /api/payments`
- `PATCH /api/payments/:id`
- `GET /api/analytics/dashboard`
- `GET /api/analytics/detailed`
- `POST /api/ai-chat`
- `GET /api/accounting/*` (IFRS accounting APIs)

---

## 🔑 Authentication

Barcha himoyalangan endpoint'lar uchun JWT token kerak:

### Header Format:
```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Cookie Format (ixtiyoriy):
Server avtomatik `accessToken` cookie'ni o'qiydi.

### Token Lifecycle:
- **Access Token**: 7 kun
- **Refresh Token**: 30 kun

### Token Yangilash:
Access token expire bo'lganda, refresh token bilan yangi access token oling:
```javascript
POST /api/auth/refresh-token
{
  "refreshToken": "YOUR_REFRESH_TOKEN"
}
```

---

## 📊 Valyuta

- **Default**: USD
- **Qo'llab-quvvatlanadigan**: USD, UZS
- **Kurs**: Markaziy Bank API'dan avtomatik yangilanadi (har 24 soatda)
- **GET** `/api/exchange-rate` - Hozirgi kursni olish

---

## 🛠️ Error Handling

### Error Response Format:
```json
{
  "message": "Error description"
}
```

### Common Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (noto'g'ri ma'lumot)
- `401` - Unauthorized (token yo'q yoki expire)
- `403` - Forbidden (ruxsat yo'q)
- `404` - Not Found
- `500` - Server Error

---

## 🚀 Qanday ishlatish?

### Frontend Integration:

#### 1. Login qilish:
```javascript
const response = await fetch('http://localhost:5000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    identifier: 'user@example.com',
    password: 'password123'
  })
});

const { user, accessToken, refreshToken } = await response.json();

// Token'larni saqlash
localStorage.setItem('accessToken', accessToken);
localStorage.setItem('refreshToken', refreshToken);
localStorage.setItem('currentUser', JSON.stringify(user));
```

#### 2. API so'rovi yuborish:
```javascript
const accessToken = localStorage.getItem('accessToken');

const response = await fetch('http://localhost:5000/api/cart', {
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});

const cart = await response.json();
```

#### 3. Token yangilash:
```javascript
const refreshToken = localStorage.getItem('refreshToken');

const response = await fetch('http://localhost:5000/api/auth/refresh-token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken })
});

const { accessToken: newAccessToken } = await response.json();
localStorage.setItem('accessToken', newAccessToken);
```

---

## 📁 Backend Struktura:

```
backend/
├── config/
│   └── config.js           # Configuration
├── middleware/
│   └── auth.js             # JWT authentication middleware
├── routes/
│   ├── auth.js             # Authentication routes
│   ├── cart.js             # Shopping cart routes
│   ├── stockHistory.js     # Stock history routes
│   └── preferences.js      # User preferences routes
├── server.js               # Main server file
└── package.json
```

---

## 🎯 Keyingi Qadamlar (Database Migration):

Hozir barcha ma'lumotlar in-memory saqlanadi. Production uchun database kerak:

1. **PostgreSQL yoki MongoDB** o'rnatish
2. **Prisma ORM** yoki **Mongoose** ishlatish
3. **Migration scripts** yozish
4. **Connection pooling** sozlash

---

**Backend tayyor!** 🎉

Barcha yangi funksiyalar ishga tushirildi. Frontend'dan ishlatishingiz mumkin!
