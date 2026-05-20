const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const app = express();

app.use(createProxyMiddleware({
    pathFilter: '/api/users',
    target: 'http://localhost:3001',
    changeOrigin: true,
    pathRewrite: { '^/api/users': '/users' }
}));

app.use(createProxyMiddleware({
    pathFilter: '/api/products',
    target: 'http://localhost:3002',
    changeOrigin: true,
    pathRewrite: { '^/api/products': '/products' }
}));

app.use(createProxyMiddleware({
    pathFilter: '/api/customers',
    target: 'http://localhost:3003',
    changeOrigin: true,
    pathRewrite: { '^/api/customers': '/customers' }
}));

app.use(createProxyMiddleware({
    pathFilter: '/api/transactions',
    target: 'http://localhost:3004',
    changeOrigin: true,
    pathRewrite: { '^/api/transactions': '/transactions' }
}));

app.listen(3000, () => {
    console.log('API Gateway running on port 3000');
});