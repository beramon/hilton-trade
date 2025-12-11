// Simple test to verify all routes are registered correctly
const http = require('http');

const testRoutes = [
    { method: 'POST', path: '/api/test', name: 'Test Route (Line 27)' },
    { method: 'POST', path: '/api/auth/register', name: 'Register Route (Line 220)' },
    { method: 'GET', path: '/api/exchange-rate', name: 'Exchange Rate Route (Line 581)' },
    { method: 'GET', path: '/api/products', name: 'Products Route (Line 586)' }
];

const makeRequest = (method, path) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                resolve({ status: res.statusCode, path, method });
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        // Send minimal valid body for POST requests
        if (method === 'POST') {
            req.write(JSON.stringify({ test: true }));
        }

        req.end();
    });
};

const runTests = async () => {
    console.log('🧪 Testing Express routes...\n');

    // Wait for server to start
    await new Promise(resolve => setTimeout(resolve, 2000));

    for (const route of testRoutes) {
        try {
            const result = await makeRequest(route.method, route.path);
            const status = result.status === 404 ? '❌ 404 NOT FOUND' : `✅ ${result.status}`;
            console.log(`${status} - ${route.method} ${route.path} - ${route.name}`);
        } catch (error) {
            console.log(`❌ ERROR - ${route.method} ${route.path} - ${route.name}: ${error.message}`);
        }
    }

    console.log('\n✅ Test completed. Check results above.');
    process.exit(0);
};

runTests().catch(console.error);
