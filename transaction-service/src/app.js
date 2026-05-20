const ProductModel = require('./models/productModel');
const { listenEvent, sendEvent } = require('./config/queue');

require('dotenv').config();
const express = require('express');
const app = express();
const transactionRoutes = require('./routes/transactionRoutes');

// Middleware untuk memproses data JSON
app.use(express.json());

// Daftarkan rute transaksi
app.use('/transactions', transactionRoutes);

// Endpoint utama untuk mengecek status service
app.get('/', (req, res) => {
    res.send('Welcome to the Transaction Microservice!');
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
    console.log(`Transaction Service running on port ${PORT}`);
    console.log(`Access API at http://localhost:${PORT}/transactions`);
});

listenEvent("CREATE_CUSTOMER", async (data) => {
    try {
        await CustomerModel.create(data.id, data.name, data.email);
        console.log("Customer berhasil direplikasi.");
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            console.log(`Customer dengan ID ${data.id} sudah ada di database, lewati replikasi.`);
        } else {
            console.error("Gagal mereplikasi customer:", error.message);
        }
    }
});
listenEvent("UPDATE_CUSTOMER", updateCustomer);
listenEvent("CREATE_PRODUCT", async (data) => {
    await ProductModel.create(data.id, data.name, data.imageUrl);
});
listenEvent("UPDATE_PRODUCT", async (data) => {
    await ProductModel.update(data.id, data.name, data.imageUrl);
});


async function createCustomer(data) {
 await CustomerModel.create(data.id, data.name, data.email);
}
async function updateCustomer(data) {
 await CustomerModel.update(data.id, data.name, data.email);
}
async function createProduct(data) {
 await ProductModel.create(data.id, data.name, data.imageUrl);
}
async function updateProduct(data) {
 await ProductModel.update(data.id, data.name, data.imageUrl);
}

const CustomerModel = require('./models/customerModel'); // Sesuaikan path

listenEvent("CREATE_CUSTOMER", async (data) => {
    await CustomerModel.create(data.id, data.name, data.email);
});