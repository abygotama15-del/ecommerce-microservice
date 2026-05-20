require('dotenv').config();
const express = require('express');
const app = express();
const customerRoutes = require('./routes/customerRoutes');

app.use(express.json());

// Daftarkan rute customer
app.use('/customers', customerRoutes);

app.get('/', (req, res) => {
    res.send('Welcome to the Customer Microservice!');
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
    console.log(`Customer Service running on port ${PORT}`);
    console.log(`Access API at http://localhost:${PORT}/customers`);
});