const express = require('express');
const app = express()
const router = express.Router();
const Post = require('../models/Post')
const Location = require('../models/Location')
const PostImage = require('../models/PostImage')
const verify = require('./verifyToken')
const multer = require('multer')
const path = require('path')
const fs = require('fs');
const { title } = require('process');

//Routes

//Upload Image
const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, path.join(__dirname, '../public/uploads/'))
    },
    filename: (req, file, callback) => {
        console.log(file)
        callback(null,Date.now()+ path.extname(file.originalname));
    }
})
const upload = multer({
    storage: storage,
    limits: {
        files: 10,
        fileSize: 5 * 1024 * 1024 // 5MB per file
    },
    fileFilter: (req, file, cb) => {
        const isImage = file && typeof file.mimetype === 'string' && file.mimetype.startsWith('image/');
        if (!isImage) return cb(new Error('Only image files are allowed'));
        return cb(null, true);
    }
});

async function attachImagesToPosts(posts) {
    const arr = Array.isArray(posts) ? posts : [posts];
    const ids = arr
        .map(p => (p && p._id ? String(p._id) : null))
        .filter(Boolean);
    if (!ids.length) return posts;

    const images = await PostImage.find({ postID: { $in: ids } })
        .sort({ order: 1, createdAt: 1 })
        .lean();

    const grouped = new Map(); // postId -> [filename]
    for (const img of images) {
        const key = String(img.postID);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(img.filename);
    }

    const mapped = arr.map((p) => {
        if (!p) return p;
        const obj = typeof p.toObject === 'function' ? p.toObject() : { ...p };
        const key = String(obj._id);
        const imgs = grouped.get(key);

        // Backward compat: if no PostImages exist yet, fall back to legacy single field.
        const normalized = (imgs && imgs.length)
            ? imgs
            : (obj.image ? [obj.image] : []);

        obj.images = normalized;
        if (!obj.image && normalized[0]) obj.image = normalized[0];
        return obj;
    });

    return Array.isArray(posts) ? mapped : mapped[0];
}

async function ensurePostImagesFromLegacy(post) {
    if (!post || !post._id) return;
    const count = await PostImage.countDocuments({ postID: post._id });
    if (count > 0) return;
    if (post.image) {
        try {
            await PostImage.create({ postID: post._id, filename: post.image, order: 0 });
        } catch (e) {
            // ignore
        }
    }
}

async function normalizeImageOrders(postId) {
    const imgs = await PostImage.find({ postID: postId }).sort({ order: 1, createdAt: 1 });
    const ops = [];
    imgs.forEach((img, idx) => {
        if (img.order !== idx) {
            ops.push({
                updateOne: {
                    filter: { _id: img._id },
                    update: { $set: { order: idx } }
                }
            });
        }
    });
    if (ops.length) await PostImage.bulkWrite(ops);
}

//Get all posts
router.get('/', async (req, res) => {
    try {
        const posts = await Post.find();
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})


//Insert a post
router.post(
    '/',
    upload.fields([
        { name: 'images', maxCount: 10 }, // new client
        { name: 'image', maxCount: 1 },   // legacy client
    ]),
    async (req, res) => {
    try {
        const imageFiles = [
            ...((req.files && req.files.images) ? req.files.images : []),
            ...((req.files && req.files.image) ? req.files.image : []),
        ];
        if (!imageFiles.length) {
            return res.status(400).json({ message: 'At least one image file is required' });
        }
        const required = ['userID','title','description','country','city','type'];
        for (const field of required) {
            if (!req.body[field]) {
                return res.status(400).json({ message: `Missing field: ${field}` });
            }
        }
        const post = new Post({
            userID:req.body.userID,
            title: req.body.title,
            description: req.body.description,
            country: req.body.country,
            city: req.body.city,
            image: imageFiles[0].filename, // legacy primary image
            status: 'pending', // Always set to pending when user creates a post
            type: req.body.type,
            categoryID: req.body.categoryID,
        });
        const savedPost = await post.save()

        // Save images as separate "table"/collection
        try {
            const docs = imageFiles.map((f, idx) => ({
                postID: savedPost._id,
                filename: f.filename,
                order: idx
            }));
            if (docs.length) {
                await PostImage.insertMany(docs);
            }
        } catch (imgErr) {
            // Don't fail post creation; keep legacy image field at least.
            console.error('Error saving post images:', imgErr);
        }
        
        // Save location if lat and lng are provided
        if (req.body.lat && req.body.lng) {
            try {
                const location = new Location({
                    postID: savedPost._id,
                    lat: parseFloat(req.body.lat),
                    lng: parseFloat(req.body.lng)
                });
                await location.save();
            } catch (locationErr) {
                // Log error but don't fail the post creation
                console.error('Error saving location:', locationErr);
            }
        }
        
        const withImages = await attachImagesToPosts(savedPost);
        return res.json(withImages)
    } catch (err) {
        return res.status(500).json({ message: err.message || String(err) })
    }
})

//Get Location By Post ID (must be before /:id route)
router.get('/:id/location', async (req, res) => {
    try {
        const location = await Location.findOne({ postID: req.params.id });
        if (!location) {
            return res.status(404).json({ message: 'Location not found for this post' });
        }
        res.json({ lat: location.lat, lng: location.lng });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

//Get Post By ID
router.get('/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
        if (!post) {
            return res.status(404).json({ message: 'Post not found' })
        }
        const postWithImages = await attachImagesToPosts(post);
        
        // Try to get location if it exists
        try {
            const location = await Location.findOne({ postID: postWithImages._id });
            const postData = { ...postWithImages };
            if (location) {
                postData.location = { lat: location.lat, lng: location.lng };
            }
            return res.json(postData);
        } catch (locationErr) {
            // If location doesn't exist, just return post without location
            return res.json(postWithImages);
        }
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})


//Delete Post By ID
router.delete('/:id', async (req, res) => {
    try {
        await PostImage.deleteMany({ postID: req.params.id });
        const deletePost = await Post.findByIdAndDelete(req.params.id)
        res.json(deletePost)

    } catch (err) {
        res.json({ message: err })
    }
})

//Update a post By ID

router.patch(
    '/:id',
    upload.fields([
        { name: 'images', maxCount: 10 }, // new client
        { name: 'image', maxCount: 1 },   // legacy client
    ]),
    async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        await ensurePostImagesFromLegacy(post);

        // Parse removed images list
        let removedImages = [];
        if (req.body.removedImages) {
            try {
                const parsed = JSON.parse(req.body.removedImages);
                removedImages = Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return res.status(400).json({ message: 'removedImages must be a JSON array' });
            }
        }

        // New uploads (supports both new client and legacy field)
        const newImageFiles = [
            ...((req.files && req.files.images) ? req.files.images : []),
            ...((req.files && req.files.image) ? req.files.image : []),
        ];

        // Remove selected images (DB + best-effort file delete)
        if (removedImages.length) {
            await PostImage.deleteMany({ postID: post._id, filename: { $in: removedImages } });
            const uploadsDir = path.join(__dirname, '../public/uploads/');
            removedImages.forEach((name) => {
                try {
                    fs.unlinkSync(path.join(uploadsDir, name));
                } catch (e) { }
            });
        }

        // Append new images at end
        if (newImageFiles.length) {
            const existingCount = await PostImage.countDocuments({ postID: post._id });
            const docs = newImageFiles.map((f, idx) => ({
                postID: post._id,
                filename: f.filename,
                order: existingCount + idx
            }));
            await PostImage.insertMany(docs);
        }

        await normalizeImageOrders(post._id);

        const finalImages = await PostImage.find({ postID: post._id }).sort({ order: 1, createdAt: 1 }).lean();
        if (!finalImages.length) {
            return res.status(400).json({ message: 'At least one image is required' });
        }

        // Only set fields if non-empty to avoid wiping data
        const updateFields = {};
        const maybeSet = (key, val) => {
            if (val === undefined || val === null) return;
            if (typeof val === 'string' && val.trim() === '') return;
            updateFields[key] = val;
        };

        maybeSet('userID', req.body.userID || req.body.id); // support old client field
        maybeSet('title', req.body.title);
        maybeSet('description', req.body.description);
        maybeSet('country', req.body.country);
        maybeSet('city', req.body.city);
        maybeSet('type', req.body.type);
        maybeSet('categoryID', req.body.categoryID);

        // keep primary image in Posts.image in sync with first ordered image
        updateFields.image = finalImages[0].filename;

        const updatePost = await Post.findByIdAndUpdate(req.params.id, { $set: updateFields }, { new: true });
        const withImages = await attachImagesToPosts(updatePost);
        return res.json(withImages);
    } catch (err) {
        return res.status(500).json({ message: err.message || String(err) })
    }
})

//Get certain amout of posts lost
router.get('/latest/lost', async (req, res) => {
    try {
        const posts = await Post.find({ type:"lost", status:"approved"} ).limit(6).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

//Get certain amout of posts found
router.get('/latest/found', async (req, res) => {
    try {
        const posts = await Post.find({ type:"found", status:"approved"} ).limit(6).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

router.get('/latest/sameArea/:city', async (req, res) => {
    try {
        const posts = await Post.find({ city:req.params.city, status:"approved"} ).limit(6).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})
//get posts by cat type
router.get('/latest/all/:type', async (req, res) => {
    try {
        const posts = await Post.find({ type:req.params.type, status:"approved"}).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

//get posts by cat
router.get('/catItems/:id', async (req, res) => {
    try {
        const posts = await Post.find({ categoryID:req.params.id, status:"approved"} ).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

//get posts by userID
router.get('/user/:id', async (req, res) => {
    try {
        const posts = await Post.find({ userID:req.params.id} ).sort({ date: -1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

//search posts
router.get('/search/:type', async (req, res) => {
    try {
        const searchQuery = req.query.q || '';
        const type = req.params.type; // 'lost', 'found', or 'all'
        
        let query = {
            status: 'approved' // Only show approved posts in search
        };
        
        // Filter by type if not 'all'
        if (type && type !== 'all') {
            query.type = type;
        }
        
        // Add search criteria if query exists
        if (searchQuery) {
            query.$or = [
                { title: { $regex: searchQuery, $options: 'i' } },
                { description: { $regex: searchQuery, $options: 'i' } },
                { country: { $regex: searchQuery, $options: 'i' } },
                { city: { $regex: searchQuery, $options: 'i' } }
            ];
        }
        
        const posts = await Post.find(query).sort({ date: 1 });
        const withImages = await attachImagesToPosts(posts || []);
        res.json(withImages || [])
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
})

// Admin routes for managing posts
// Get posts with filtering and pagination for admin
router.get('/admin/manage', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status; // pending, approved, rejected, deleted, or 'all'
         const country = req.query.country;
        const type = req.query.type; // lost, found, or 'all'
        const skip = (page - 1) * limit;
        
        let query = {};
        if (status && status !== 'all') {
            query.status = status;
        }
        if (type && type !== 'all') {
            query.type = type;
        }
        if (country && country !== 'all') {
            query.country = country;
        }
        
        const posts = await Post.find(query)
         .collation({ locale: 'en', strength: 2 })
            .sort({ date: 1 })
            .skip(skip)
            .limit(limit);
        const postsWithImages = await attachImagesToPosts(posts || []);
            
        const total = await Post.countDocuments(query);
        
        res.json({
            posts: postsWithImages || [],
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalPosts: total
        });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Approve a post
router.patch('/admin/approve/:id', async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $set: { status: 'approved' } },
            { new: true }
        );
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Reject a post
router.patch('/admin/reject/:id', async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $set: { status: 'rejected' } },
            { new: true }
        );
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});


// Mark post as deleted (soft delete)
router.patch('/admin/mark-deleted/:id', async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $set: { status: 'deleted' } },
            { new: true }
        );
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) })
    }
});

// Multer / upload errors (business-friendly response)
router.use((err, req, res, next) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
        // e.g. LIMIT_FILE_SIZE, LIMIT_FILE_COUNT
        return res.status(400).json({ message: err.message });
    }
    if (err && err.message) {
        return res.status(400).json({ message: err.message });
    }
    return res.status(400).json({ message: 'Upload failed' });
});

module.exports = router;