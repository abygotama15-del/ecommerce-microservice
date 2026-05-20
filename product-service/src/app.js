const ProductModel = require('./models/productModel');
const { listenEvent, sendEvent } = require('./config/queue');

require('dotenv').config();
const express = require('express');
const app = express();
const productRoutes = require('./routes/productRoutes');

app.use(express.json());

// Daftarkan rute produk
app.use('/products', productRoutes);

app.get('/', (req, res) => {
    res.send('Welcome to the Product Microservice!');
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
    console.log(`Product Service running on port ${PORT}`);
    console.log(`Access API at http://localhost:${PORT}/products`);
});

listenEvent("UPDATE_PRODUCT_STOCK", updateStock);


async function updateStock(data) {
 await ProductModel.updateStock(data.id, data.stock);
}
