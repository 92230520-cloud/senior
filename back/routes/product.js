const express = require('express');
const router = express.Router();
const Product = require('../models/Product');


router.get('/', async (req, res) => {
    try {
        const products = await Product.find().sort({ date: -1 });
        res.json(products || []);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});







module.exports = router;
