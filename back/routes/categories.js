const express = require('express');
const router = express.Router();
const Category = require('../models/Category')
const AISuggestion = require('../models/AISuggestion')
const verify = require('./verifyToken')
const multer = require('multer')
const path = require('path')
const https = require('https')

//Routes


//Get all categories
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find();
        res.send(categories)
    } catch (err) {
        res.json({ message: err })
    }
})

// Insert multiple categories
router.post('/bulk', async (req, res) => {
    try {
        if (!Array.isArray(req.body.categories) || req.body.categories.length === 0) {
            return res.status(400).json({ message: 'Categories array is required' });
        }

        const savedCategories = await Category.insertMany(req.body.categories);
        return res.json(savedCategories);
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});



//Insert a cat
router.post('/', async (req, res) => {
    const category = new Category({
        name: req.body.name,
        icon: req.body.icon,
    });
    try {
        const savedCategory = await category.save()
       return res.json(savedCategory)
    } catch (err) {
        return  res.json({ message: err })
    }
})

//Get Category By ID
router.get('/:id', async (req, res) => {
    try {
        const category = await Category.findById(req.params.id)
        res.json(category)

    } catch (err) {
        res.json({ message: err })
    }
})


//Delete Category By ID
router.delete('/:id', async (req, res) => {
    try {
        const deleteCategory = await Category.findByIdAndDelete(req.params.id)
        res.json(deleteCategory)

    } catch (err) {
        res.json({ message: err })
    }
})

//Update a Category By ID

router.patch('/:id', async (req, res) => {
    try {
        const updateCategory = await Category.findByIdAndUpdate(req.params.id, {
            $set: {
                name: req.body.name,
                icon: req.body.icon,
                
            }
        })
        res.json(updateCategory)

    } catch (err) {
        res.json({ message: err })
    }
})

// AI Suggest Category based on title and description using Hugging Face AI
router.post('/ai-suggest', async (req, res) => {
    try {
        const { title, description, userID } = req.body;

        if (!title && !description) {
            return res.status(400).json({ message: 'Title or description is required' });
        }

        // Get all categories
        const categories = await Category.find();
        if (categories.length === 0) {
            return res.status(404).json({ message: 'No categories found' });
        }

        // Combine title and description for AI analysis
        const textToAnalyze = `${title || ''} ${description || ''}`.trim();
        
        if (!textToAnalyze) {
            return res.status(400).json({ message: 'Text to analyze is empty' });
        }

        // Extract category names for zero-shot classification
        const categoryLabels = categories.map(cat => cat.name);

        
        const aiData = await callHuggingFaceAPI(textToAnalyze, categoryLabels);
        return await processAIResponse(aiData, categories, res, { title, description, userID });

    } catch (err) {
        console.error('AI suggestion error:', err);
        res.status(500).json({ 
            message: 'Failed to get AI suggestion', 
            error: err.message 
        });
    }
});

// Helper function to call Hugging Face AI API
function callHuggingFaceAPI(text, labels) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            inputs: text,
            parameters: {
                candidate_labels: labels
            }
        });

        const headers = {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
        };

       
        const apiToken = process.env.HUGGINGFACE_API_TOKEN;
        if (apiToken) {
            headers['Authorization'] = `Bearer ${apiToken}`;
        }

        const options = {
            hostname: 'router.huggingface.co',
            path: '/hf-inference/models/facebook/bart-large-mnli',
            method: 'POST',
            headers: headers
        };

        const req = https.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                if (res.statusCode === 503) {
                    // Model is loading, try fallback
                    console.log('Primary model loading, trying fallback...');
                    return callFallbackAPI(text, labels)
                        .then(resolve)
                        .catch(reject);
                }

                if (res.statusCode === 401 || res.statusCode === 403) {
                    return reject(new Error('Authentication required. You can get a free API token from https://huggingface.co/settings/tokens (no payment needed). Add it to your .env file as HUGGINGFACE_API_TOKEN'));
                }

                if (res.statusCode !== 200) {
                    // Try to parse error message
                    let errorMsg = `AI API error: ${res.statusCode}`;
                    try {
                        const errorData = JSON.parse(data);
                        errorMsg = errorData.error || errorData.message || errorMsg;
                    } catch (e) {
                        errorMsg += ` - ${data.substring(0, 200)}`;
                    }
                    return reject(new Error(errorMsg));
                }

                try {
                    const jsonData = JSON.parse(data);
                    console.log('Raw AI API Response (primary model):', JSON.stringify(jsonData, null, 2));
                    resolve(jsonData);
                } catch (err) {
                    console.error('Failed to parse AI response. Raw data:', data);
                    reject(new Error('Failed to parse AI response'));
                }
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        req.write(postData);
        req.end();
    });
}

// Fallback to smaller, faster model
function callFallbackAPI(text, labels) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            inputs: text,
            parameters: {
                candidate_labels: labels
            }
        });

        const headers = {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
        };

        // Add API token if available (optional - free tier may work without it)
        const apiToken = process.env.HUGGINGFACE_API_TOKEN;
        if (apiToken) {
            headers['Authorization'] = `Bearer ${apiToken}`;
        }

        const options = {
            hostname: 'router.huggingface.co',
            path: '/hf-inference/models/typeform/distilbert-base-uncased-mnli',
            method: 'POST',
            headers: headers
        };

        const req = https.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                if (res.statusCode === 401 || res.statusCode === 403) {
                    return reject(new Error('Authentication required. You can get a free API token from https://huggingface.co/settings/tokens (no payment needed). Add it to your .env file as HUGGINGFACE_API_TOKEN'));
                }

                if (res.statusCode !== 200) {
                    let errorMsg = 'AI models are currently unavailable. Please try again in a moment.';
                    try {
                        const errorData = JSON.parse(data);
                        errorMsg = errorData.error || errorData.message || errorMsg;
                    } catch (e) {
                        // Keep default message
                    }
                    return reject(new Error(errorMsg));
                }

                try {
                    const jsonData = JSON.parse(data);
                    console.log('Raw AI API Response (fallback model):', JSON.stringify(jsonData, null, 2));
                    resolve(jsonData);
                } catch (err) {
                    console.error('Failed to parse AI response. Raw data:', data);
                    reject(new Error('Failed to parse AI response'));
                }
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        req.write(postData);
        req.end();
    });
}

// Helper function to process AI response
async function processAIResponse(aiData, categories, res, requestData = {}) {
    try {
        // Log the AI response for debugging
        console.log('AI Response:', JSON.stringify(aiData, null, 2));
        console.log('Available categories:', categories.map(c => c.name));

        // Handle different response formats
        let labels, scores;
        
        // Format 1: Array of {label, score} objects (new format)
        if (Array.isArray(aiData) && aiData.length > 0 && aiData[0].label !== undefined) {
            labels = aiData.map(item => item.label);
            scores = aiData.map(item => item.score);
            console.log('Detected array format with label/score objects');
        }
        // Format 2: Object with labels and scores arrays (old format)
        else if (aiData.labels && aiData.scores) {
            labels = aiData.labels;
            scores = aiData.scores;
            console.log('Detected object format with labels/scores arrays');
        }
        // Format 3: Single object with sequence and scores
        else if (aiData.sequence && aiData.scores) {
            // Some models return sequence instead of labels
            labels = Array.isArray(aiData.sequence) ? aiData.sequence : [aiData.sequence];
            scores = aiData.scores;
            console.log('Detected sequence format');
        }
        else {
            console.error('Invalid AI response format. Received:', JSON.stringify(aiData, null, 2));
            throw new Error('Invalid AI response format - expected array of {label, score} or object with labels/scores');
        }

        if (!labels || !scores || labels.length === 0) {
            throw new Error('Invalid AI response format - empty labels or scores');
        }

        // Find the category with highest score
        const bestLabel = labels[0];
        const bestScore = scores[0];

        console.log(`AI suggested label: "${bestLabel}" with score: ${bestScore}`);

        // Find matching category from database - try exact match first
        let suggestedCategory = categories.find(
            cat => cat.name.toLowerCase() === bestLabel.toLowerCase()
        );

        // If no exact match, try partial/fuzzy matching
        if (!suggestedCategory) {
            console.log('No exact match found, trying fuzzy matching...');
            
            // Try to find category that contains the label or label contains category
            suggestedCategory = categories.find(cat => {
                const catName = cat.name.toLowerCase();
                const label = bestLabel.toLowerCase();
                return catName.includes(label) || label.includes(catName);
            });

            // If still no match, try matching against all labels and pick the best matching category
            if (!suggestedCategory) {
                console.log('No fuzzy match found, checking all AI labels...');
                
                // Check all labels returned by AI and find best matching category
                for (let i = 0; i < labels.length; i++) {
                    const label = labels[i].toLowerCase();
                    const score = scores[i];
                    
                    // Try to find a category that matches this label
                    const match = categories.find(cat => {
                        const catName = cat.name.toLowerCase();
                        // Check for exact match, contains, or similar words
                        return catName === label || 
                               catName.includes(label) || 
                               label.includes(catName) ||
                               areSimilar(catName, label);
                    });
                    
                    if (match && score > 0.2) { // Only use if score is reasonable
                        suggestedCategory = match;
                        console.log(`Found match: "${match.name}" for AI label "${labels[i]}"`);
                        break;
                    }
                }
            }
        }

        // If still no match found, return error instead of random category
        if (!suggestedCategory) {
            console.error('Could not match any category. AI labels:', aiData.labels);
            return res.status(400).json({
                message: 'Could not determine category. Please select manually.',
                aiLabels: aiData.labels,
                aiScores: aiData.scores
            });
        }

        // Determine confidence level based on AI score
        let confidence = 'low';
        if (bestScore >= 0.7) confidence = 'high';
        else if (bestScore >= 0.4) confidence = 'medium';

        console.log(`Final suggestion: "${suggestedCategory.name}" with ${confidence} confidence`);

        // Save suggestion to database
        let savedSuggestion = null;
        if (requestData.userID) {
            try {
                savedSuggestion = new AISuggestion({
                    userID: requestData.userID,
                    title: requestData.title || '',
                    description: requestData.description || '',
                    suggestedCategoryId: suggestedCategory._id,
                    suggestedCategoryName: suggestedCategory.name,
                    aiScore: bestScore,
                    confidence: confidence,
                    aiLabel: bestLabel,
                    wasAccepted: null // Will be updated when user accepts/rejects
                });
                await savedSuggestion.save();
                console.log('AI suggestion saved to database:', savedSuggestion._id);
            } catch (saveErr) {
                console.error('Error saving AI suggestion:', saveErr);
                // Don't fail the request if saving fails
            }
        }

        res.json({
            suggestedCategoryId: suggestedCategory._id,
            suggestedCategoryName: suggestedCategory.name,
            confidence: confidence,
            aiScore: bestScore,
            aiLabel: bestLabel,
            suggestionId: savedSuggestion ? savedSuggestion._id : null // Include suggestion ID
        });

    } catch (err) {
        console.error('Error processing AI response:', err);
        console.error('AI Data received:', JSON.stringify(aiData, null, 2));
        // Return error instead of random category
        return res.status(500).json({
            message: 'Failed to process AI response',
            error: err.message
        });
    }
}

// Helper function to check if two words are similar
function areSimilar(word1, word2) {
    // Simple similarity check - check if one word is contained in the other
    if (word1.length < 3 || word2.length < 3) return false;
    
    // Check for common pet-related terms
    const petTerms = ['pet', 'dog', 'cat', 'animal'];
    const hasPetTerm1 = petTerms.some(term => word1.includes(term));
    const hasPetTerm2 = petTerms.some(term => word2.includes(term));
    if (hasPetTerm1 && hasPetTerm2) return true;
    
    // Check if one contains the other (for plurals like "pets" vs "pet")
    return word1.includes(word2.substring(0, Math.min(4, word2.length))) ||
           word2.includes(word1.substring(0, Math.min(4, word1.length)));
}

// Get all AI suggestions (Admin only)
router.get('/ai-suggestions', verify, async (req, res) => {
    try {
        // Check if user is admin
        const User = require('../models/User');
        const user = await User.findById(req.user._id || req.user.id || req.user);
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }

        const suggestions = await AISuggestion.find()
            .populate('suggestedCategoryId', 'name icon')
            .sort({ date: -1 })
            .limit(1000); // Limit to prevent huge responses

        res.json(suggestions || []);
    } catch (err) {
        console.error('Error fetching AI suggestions:', err);
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Get AI suggestions for a specific user
router.get('/ai-suggestions/user/:userId', verify, async (req, res) => {
    try {
        // Verify user can only see their own suggestions
        const tokenUserId = String(req.user._id || req.user.id || req.user);
        const requestUserId = String(req.params.userId);
        if (tokenUserId !== requestUserId) {
            return res.status(403).json({ message: 'Unauthorized: Cannot access other users suggestions' });
        }

        const suggestions = await AISuggestion.find({ userID: requestUserId })
            .populate('suggestedCategoryId', 'name icon')
            .sort({ date: -1 });

        res.json(suggestions || []);
    } catch (err) {
        console.error('Error fetching user AI suggestions:', err);
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Update suggestion acceptance status (when user accepts/rejects)
router.patch('/ai-suggestions/:id', verify, async (req, res) => {
    try {
        const { wasAccepted } = req.body;
        const suggestionId = req.params.id;

        if (wasAccepted === undefined || wasAccepted === null) {
            return res.status(400).json({ message: 'wasAccepted field is required (true/false)' });
        }

        const suggestion = await AISuggestion.findById(suggestionId);
        if (!suggestion) {
            return res.status(404).json({ message: 'Suggestion not found' });
        }

        // Verify user owns this suggestion
        const tokenUserId = String(req.user._id || req.user.id || req.user);
        if (tokenUserId !== String(suggestion.userID)) {
            return res.status(403).json({ message: 'Unauthorized: Cannot update other users suggestions' });
        }

        suggestion.wasAccepted = wasAccepted === true;
        await suggestion.save();

        res.json({
            message: 'Suggestion status updated',
            suggestion: suggestion
        });
    } catch (err) {
        console.error('Error updating suggestion:', err);
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Get AI suggestions statistics (Admin only)
router.get('/ai-suggestions/stats', verify, async (req, res) => {
    try {
        // Check if user is admin
        const User = require('../models/User');
        const user = await User.findById(req.user._id || req.user.id || req.user);
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }

        const total = await AISuggestion.countDocuments();
        const accepted = await AISuggestion.countDocuments({ wasAccepted: true });
        const rejected = await AISuggestion.countDocuments({ wasAccepted: false });
        const pending = await AISuggestion.countDocuments({ wasAccepted: null });

        // Average AI score
        const avgScoreResult = await AISuggestion.aggregate([
            { $group: { _id: null, avgScore: { $avg: '$aiScore' } } }
        ]);
        const avgScore = avgScoreResult.length > 0 ? avgScoreResult[0].avgScore : 0;

        // Confidence distribution
        const highConfidence = await AISuggestion.countDocuments({ confidence: 'high' });
        const mediumConfidence = await AISuggestion.countDocuments({ confidence: 'medium' });
        const lowConfidence = await AISuggestion.countDocuments({ confidence: 'low' });

        res.json({
            total,
            accepted,
            rejected,
            pending,
            acceptanceRate: total > 0 ? ((accepted / total) * 100).toFixed(2) + '%' : '0%',
            averageScore: avgScore.toFixed(4),
            confidenceDistribution: {
                high: highConfidence,
                medium: mediumConfidence,
                low: lowConfidence
            }
        });
    } catch (err) {
        console.error('Error fetching AI suggestions stats:', err);
        res.status(500).json({ message: err.message || String(err) });
    }
});



module.exports = router;