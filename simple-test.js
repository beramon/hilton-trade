// Simple test to check auth endpoint

const http = require('http');

const data = JSON.stringify({
    fullName: 'Test User',
    email: 'test' + Date.now() + '@example.com',
    phone: '+998901234567',
    passportSeries: 'AA1234567',
    password: 'test123'
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/register',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

console.log('Testing POST /api/auth/register...\n');

const req = http.request(options, (res) => {
    console.log(`Status Code: ${res.statusCode}`);
    console.log(`Headers:`, res.headers);

    let body = '';

    res.on('data', (chunk) => {
        body += chunk;
    });

    res.on('end', () => {
        console.log('\nResponse Body:');
        try {
            const json = JSON.parse(body);
            console.log(JSON.stringify(json, null, 2));

            if (json.accessToken) {
                console.log('\n✅ SUCCESS! JWT token received!');
            }
        } catch (e) {
            console.log('Raw response (not JSON):');
            console.log(body.substring(0, 500));
        }
    });
});

req.on('error', (error) => {
    console.error('Error:', error.message);
});

req.write(data);
req.end();
