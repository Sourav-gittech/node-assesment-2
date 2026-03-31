const express = require('express');
const router = express.Router();

const customerRoute = require('./customerRoute');
const adminRoute = require('./adminRoute');

router.use('/', customerRoute);
router.use('/admin', adminRoute);

module.exports = router;
