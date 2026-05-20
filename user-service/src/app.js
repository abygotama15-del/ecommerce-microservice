require('dotenv').config();
const express = require('express');
const app = express();
const userRoutes = require('./routes/userRoutes');

app.use(express.json());

// Daftarkan rute user
app.use('/users', userRoutes);

app.get('/', (req, res) => {
    res.send('Welcome to the User Microservice!');
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`User Service running on port ${PORT}`);
    console.log(`Access API at http://localhost:${PORT}/users`);
});