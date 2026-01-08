const express = require('express');
const router = express.Router();
const User = require('../models/User');
const BannedUser = require('../models/BannedUser');
const { registerValidation, loginValidation } = require('../validation')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const verified = require('./verifyToken')
const verifyAdmin = require('./verifyAdmin')
//Routes

//REGISTER
router.post('/register', async (req, res) => {

    //validation
    const { error } = registerValidation(req.body)
    if (error) return res.status(400).send(error.details[0].message)

    //checking if the email is unique
    const emailExist = await User.findOne({ email: req.body.email });
    if (emailExist) return ({ message: "Email already exist" })

    //Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(req.body.password, salt)


    //adding user
    const user = new User({
        username: req.body.username,
        email: req.body.email,
        password: hashPassword,
        role: req.body.role
    })
    try {
        const saveUser = await user.save();
        res.json({ id: user._id, email: user.email, role: user.role })
    } catch (err) {
        res.json({ meesage: err })
    }

})


//LOGIN
router.post('/login', async (req, res) => {
    const { error } = loginValidation(req.body)
    if (error) return res.status(400).json({ message: error.details[0].message })

    //checking if the user exist
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(400).json({ message: "Email or password is incorrect" })

    // check if user is banned
    // check if user is banned
    const bannedUser = await BannedUser.findOne({ email: req.body.email });
    if (bannedUser) {
        // Check if ban has expired
        if (bannedUser.bannedTo && new Date() > new Date(bannedUser.bannedTo)) {
            await BannedUser.findByIdAndDelete(bannedUser._id);
        } else {
            return res.status(403).json({
                message: "Access denied. You have been banned from the system.",
                reason: bannedUser.reason,
                bannedFrom: bannedUser.bannedFrom,
                bannedTo: bannedUser.bannedTo
            });
        }
    }

    //checking if password is correct
    const validPass = await bcrypt.compare(req.body.password, user.password)
    if (!validPass) return res.status(400).json({ message: "Email or password is incorrect" })

    //create and assign token
    const token = jwt.sign({ _id: user._id, role: user.role }, process.env.TOKEN_SECRET)
    res.header('auth-token', token).json({ data: { username: user.username, email: user.email, id: user._id, role: user.role }, access_token: token })
})

//Get user By Id
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
        res.json({ 
            id: user.id, 
            username: user.username, 
            email: user.email,
            fullName: user.fullName || '',
            lastName: user.lastName || ''
        })

    } catch (err) {
        res.json({ message: err })
    }
})

//update a user 
router.patch('/:id', async (req, res) => {
    try {
        const updateData = {
            username: req.body.username,
            email: req.body.email,
        };

        // Add fullName and lastName if provided
        if (req.body.fullName !== undefined) {
            updateData.fullName = req.body.fullName;
        }
        if (req.body.lastName !== undefined) {
            updateData.lastName = req.body.lastName;
        }

        if (req.body.password) {
            const salt = await bcrypt.genSalt(10);
            const hashPassword = await bcrypt.hash(req.body.password, salt)
            updateData.password = hashPassword;
            const updateUser = await User.findByIdAndUpdate(req.params.id, {
                $set: updateData
            }, { new: true })
            return res.json(updateUser)
        }
        else {
            const updateUser = await User.findByIdAndUpdate(req.params.id, {
                $set: updateData
            }, { new: true })
            return res.json(updateUser)
        }


    } catch (err) {
        res.json({ message: err })
    }
})

// Admin routes for user management
// Get all users with pagination (admin only)
router.get('/admin/users', verifyAdmin, async (req, res) => {
    try {


        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const users = await User.find({}, { password: 0 }) // Exclude password field
            .sort({ date: -1 })
            .skip(skip)
            .limit(limit);

        const total = await User.countDocuments();

        // Enhance users with ban status
        const usersWithBanStatus = await Promise.all(users.map(async (user) => {
            const banned = await BannedUser.findOne({ userId: user._id });
            return {
                ...user.toObject(),
                isBanned: !!banned
            };
        }));

        res.json({
            users: usersWithBanStatus || [],
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalUsers: total
        });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Get user by ID (admin only)
router.get('/admin/users/:id', verifyAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id, { password: 0 });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Update user role (admin only)
router.patch('/admin/users/:id/role', verifyAdmin, async (req, res) => {
    try {
        const { role } = req.body;
        if (!role || (role !== '0' && role !== '1')) {
            return res.status(400).json({ message: 'Invalid role. Must be "0" (admin) or "1" (user)' });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: { role: role } },
            { new: true, select: '-password' }
        );

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Delete user (admin only)
router.delete('/admin/users/:id', verifyAdmin, async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
       
        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Create new user (admin only)
router.post('/admin/users', verifyAdmin, async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Username, email, and password are required' });
        }

        // Check if email already exists
        const emailExist = await User.findOne({ email: email });
        if (emailExist) {
            return res.status(400).json({ message: 'Email already exists' });
        }

        // Hash the password
        const salt = await bcrypt.genSalt(10);
        const hashPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = new User({
            username: username,
            email: email,
            password: hashPassword,
            role: role || '1' // Default to regular user
        });

        const savedUser = await user.save();

        // Return user without password
        const { password: _, ...userWithoutPassword } = savedUser.toObject();
        res.json(userWithoutPassword);

    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Ban user (admin only)
router.post('/admin/users/:id/ban', verifyAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Prevent admin from banning themselves
        if (user._id.toString() === req.user._id.toString()) {
            return res.status(400).json({ message: 'You cannot ban yourself' });
        }

        // Check if already banned
        const existingBan = await BannedUser.findOne({ userId: user._id });
        if (existingBan) {
            return res.status(400).json({ message: 'User is already banned' });
        }

        const { reason, bannedTo } = req.body;

        const bannedUser = new BannedUser({
            userId: user._id,
            email: user.email,
            reason: reason,
            bannedTo: bannedTo,
            bannedBy: req.user._id // user id from verifyAdmin middleware
        });

        await bannedUser.save();

        res.json({ message: 'User has been banned successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Unban user (admin only)
router.post('/admin/users/:id/unban', verifyAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if banned
        const existingBan = await BannedUser.findOne({ userId: user._id });
        if (!existingBan) {
            return res.status(400).json({ message: 'User is not banned' });
        }

        await BannedUser.findOneAndDelete({ userId: user._id });

        res.json({ message: 'User has been unbanned successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

module.exports = router