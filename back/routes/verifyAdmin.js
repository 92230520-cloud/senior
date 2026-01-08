const jwt = require('jsonwebtoken');

module.exports = function verifyAdmin(req, res, next) {
    const token = req.header('auth-token');
    if (!token) return res.status(401).send('Access Denied');

    try {
        const verified = jwt.verify(token, process.env.TOKEN_SECRET);
        req.user = verified;
        
        // Check if user has admin role (role "0" is admin)
        if (verified.role !== '0') {
            return res.status(403).json({ message: 'Admin access required' });
        }
        
        next();
    } catch (err) {
        res.status(400).json({ message: 'Invalid Token' });
    }
};

