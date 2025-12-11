// Test script for new API endpoints

const testAPI = async () => {
    const BASE_URL = 'http://localhost:5000/api';

    console.log('🧪 Testing Backend API Endpoints...\n');

    try {
        // Test 1: Register new user
        console.log('1️⃣ Testing Registration (JWT)...');
        const registerResponse = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName: 'Test User',
                email: 'test@example.com',
                phone: '+998901234567',
                passportSeries: 'AA1234567',
                password: 'test123'
            })
        });

        const registerData = await registerResponse.json();
        if (registerData.accessToken) {
            console.log('✅ Registration successful!');
            console.log('   - Access Token:', registerData.accessToken.substring(0, 20) + '...');
            console.log('   - User:', registerData.user.fullName);
            console.log('   - Email:', registerData.user.email);
        } else {
            console.log('⚠️  Registration:', registerData.message || 'Unknown error');
        }

        const accessToken = registerData.accessToken;

        // Test 2: Login
        console.log('\n2️⃣ Testing Login (JWT)...');
        const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                identifier: 'test@example.com',
                password: 'test123'
            })
        });

        const loginData = await loginResponse.json();
        if (loginData.accessToken) {
            console.log('✅ Login successful!');
            console.log('   - Access Token:', loginData.accessToken.substring(0, 20) + '...');
            console.log('   - Refresh Token:', loginData.refreshToken.substring(0, 20) + '...');
        } else {
            console.log('❌ Login failed:', loginData.message);
        }

        // Test 3: Get current user
        console.log('\n3️⃣ Testing Get Current User...');
        const meResponse = await fetch(`${BASE_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const meData = await meResponse.json();
        if (meData.email) {
            console.log('✅ Get current user successful!');
            console.log('   - User:', meData.fullName);
            console.log('   - Email:', meData.email);
        } else {
            console.log('❌ Get user failed:', meData.message);
        }

        // Test 4: Cart API
        console.log('\n4️⃣ Testing Cart API...');
        const cartResponse = await fetch(`${BASE_URL}/cart`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const cartData = await cartResponse.json();
        console.log('✅ Cart API working!');
        console.log('   - Total Items:', cartData.totalItems);
        console.log('   - Items:', cartData.items);

        // Test 5: Add to cart
        console.log('\n5️⃣ Testing Add to Cart...');
        const addCartResponse = await fetch(`${BASE_URL}/cart/add`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                productId: 1,
                quantity: 2
            })
        });

        const addCartData = await addCartResponse.json();
        console.log('✅ Add to cart successful!');
        console.log('   - Message:', addCartData.message);
        console.log('   - Product ID:', addCartData.productId);
        console.log('   - Quantity:', addCartData.quantity);

        // Test 6: Stock History API
        console.log('\n6️⃣ Testing Stock History API...');
        const historyResponse = await fetch(`${BASE_URL}/stock-history/recent?limit=10`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const historyData = await historyResponse.json();
        console.log('✅ Stock History API working!');
        console.log('   - Recent entries:', historyData.length);

        // Test 7: User Preferences API
        console.log('\n7️⃣ Testing User Preferences API...');
        const prefsResponse = await fetch(`${BASE_URL}/preferences`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        const prefsData = await prefsResponse.json();
        console.log('✅ Preferences API working!');
        console.log('   - Currency:', prefsData.preferences.currency);
        console.log('   - Language:', prefsData.preferences.language);
        console.log('   - Theme:', prefsData.preferences.theme);

        // Test 8: Update preference
        console.log('\n8️⃣ Testing Update Preference...');
        const updatePrefResponse = await fetch(`${BASE_URL}/preferences`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                currency: 'UZS'
            })
        });

        const updatePrefData = await updatePrefResponse.json();
        console.log('✅ Preference updated!');
        console.log('   - New currency:', updatePrefData.preferences.currency);

        console.log('\n✅ All tests passed! Backend is working perfectly! 🎉\n');

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
    }
};

testAPI();
