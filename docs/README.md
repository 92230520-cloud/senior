# شرح الميزات - من الواجهة الأمامية إلى الخادم

هذا الملف يشرح بالتفصيل كيف تعمل ثلاث ميزات رئيسية في النظام: اختيار الفئة بالذكاء الاصطناعي، إدارة الملاحظات من قبل المسؤولين، وميزة الإبلاغ عن المنشورات.

---

## 1. ميزة اختيار الفئة بالذكاء الاصطناعي (AI Category Selection)

### نظرة عامة
هذه الميزة تستخدم الذكاء الاصطناعي لاقتراح الفئة المناسبة للمنشور بناءً على العنوان والوصف الذي يكتبه المستخدم.

---

### الواجهة الأمامية (Frontend) - `PostUpload.js`

#### السطر 150-188: دالة `handleAISuggest`
```javascript
const handleAISuggest = async () => {
```
- **السطر 150**: تعريف دالة غير متزامنة (async) اسمها `handleAISuggest` - هذه الدالة يتم استدعاؤها عندما يضغط المستخدم على زر "AI Suggest"

```javascript
    if (!title && !desc) {
        toast.error("Please enter a title or description first");
        return;
    }
```
- **السطر 151-154**: التحقق من وجود عنوان أو وصف - إذا لم يكن هناك أي منهما، تظهر رسالة خطأ للمستخدم وتتوقف الدالة

```javascript
    setAiLoading(true);
```
- **السطر 156**: تفعيل حالة التحميل - هذا يجعل الزر يظهر "Thinking..." أثناء انتظار الرد من الخادم

```javascript
    try {
        const response = await fetch("http://localhost:5000/category/ai-suggest", {
```
- **السطر 157-158**: بدء محاولة الاتصال بالخادم - استخدام `fetch` لإرسال طلب POST إلى المسار `/category/ai-suggest`

```javascript
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            credentials: "include",
```
- **السطر 159-163**: تحديد نوع الطلب (POST) وإعداد رؤوس HTTP - `credentials: "include"` يضمن إرسال ملفات تعريف الارتباط مع الطلب

```javascript
            body: JSON.stringify({
                title: title,
                description: desc,
                userID: userID, 
            }),
```
- **السطر 165-169**: تحويل البيانات إلى JSON وإرسالها - يتم إرسال العنوان والوصف ومعرف المستخدم إلى الخادم

```javascript
        const data = await response.json();
```
- **السطر 172**: انتظار الرد من الخادم وتحويله من JSON إلى كائن JavaScript

```javascript
        if (response.ok && data.suggestedCategoryId) {
            setCategory(data.suggestedCategoryId);
            toast.success(`AI suggested: ${data.suggestedCategoryName}`, {
                autoClose: 2000,
            });
        } else {
            toast.error("Could not suggest a category. Please select manually.");
        }
```
- **السطر 174-181**: التحقق من نجاح الطلب - إذا نجح، يتم تعيين الفئة المقترحة في القائمة المنسدلة وإظهار رسالة نجاح. وإلا تظهر رسالة خطأ

```javascript
    } catch (err) {
        console.error("AI suggestion error:", err);
        toast.error("Failed to get AI suggestion. Please try again.");
    } finally {
        setAiLoading(false);
    }
```
- **السطر 182-187**: معالجة الأخطاء - إذا حدث خطأ، يتم طباعته في الكونسول وإظهار رسالة خطأ للمستخدم. `finally` يضمن إيقاف حالة التحميل حتى لو حدث خطأ

#### السطر 455-477: زر AI Suggest في الواجهة
```javascript
<button
    type="button"
    onClick={handleAISuggest}
    disabled={aiLoading || (!title && !desc)}
    className="btn btn-sm btn-outline-primary"
```
- **السطر 455-460**: زر "AI Suggest" - عند الضغط عليه يتم استدعاء `handleAISuggest`. الزر معطل إذا كان التحميل جارياً أو لم يكن هناك عنوان أو وصف

```javascript
    {aiLoading ? (
        <>
            <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
            Thinking...
        </>
    ) : (
        <>
            <i className="fas fa-robot me-1"></i>
            AI Suggest
        </>
    )}
```
- **السطر 466-476**: عرض حالة الزر - أثناء التحميل يظهر "Thinking..." مع أيقونة دوارة، وإلا يظهر "AI Suggest" مع أيقونة الروبوت

---

### الخادم (Backend) - `categories.js`

#### السطر 95-130: مسار `/ai-suggest`
```javascript
router.post('/ai-suggest', async (req, res) => {
```
- **السطر 95**: تعريف مسار POST باسم `/ai-suggest` - هذا المسار يستقبل طلبات اقتراح الفئة من الواجهة الأمامية

```javascript
    try {
        const { title, description, userID } = req.body;
```
- **السطر 96-97**: استخراج البيانات من الطلب - يتم أخذ العنوان والوصف ومعرف المستخدم من جسم الطلب

```javascript
        if (!title && !description) {
            return res.status(400).json({ message: 'Title or description is required' });
        }
```
- **السطر 99-101**: التحقق من وجود بيانات - إذا لم يكن هناك عنوان أو وصف، يتم إرجاع خطأ 400

```javascript
        const categories = await Category.find();
        if (categories.length === 0) {
            return res.status(404).json({ message: 'No categories found' });
        }
```
- **السطر 103-107**: جلب جميع الفئات من قاعدة البيانات - إذا لم توجد فئات، يتم إرجاع خطأ 404

```javascript
        const textToAnalyze = `${title || ''} ${description || ''}`.trim();
```
- **السطر 110**: دمج العنوان والوصف في نص واحد - هذا النص سيتم إرساله للذكاء الاصطناعي للتحليل

```javascript
        if (!textToAnalyze) {
            return res.status(400).json({ message: 'Text to analyze is empty' });
        }
```
- **السطر 112-114**: التحقق من أن النص غير فارغ

```javascript
        const categoryLabels = categories.map(cat => cat.name);
```
- **السطر 117**: استخراج أسماء الفئات - يتم إنشاء مصفوفة بأسماء جميع الفئات المتاحة

```javascript
        const aiData = await callHuggingFaceAPI(textToAnalyze, categoryLabels);
        return await processAIResponse(aiData, categories, res, { title, description, userID });
```
- **السطر 120-121**: استدعاء API الذكاء الاصطناعي ثم معالجة الرد - يتم إرسال النص وأسماء الفئات إلى Hugging Face API، ثم معالجة النتيجة

#### السطر 133-210: دالة `callHuggingFaceAPI`
```javascript
function callHuggingFaceAPI(text, labels) {
    return new Promise((resolve, reject) => {
```
- **السطر 133-134**: تعريف دالة للاتصال بـ Hugging Face API - تستخدم Promise للتعامل مع الطلبات غير المتزامنة

```javascript
        const postData = JSON.stringify({
            inputs: text,
            parameters: {
                candidate_labels: labels
            }
        });
```
- **السطر 135-140**: إعداد البيانات للإرسال - يتم تحويل النص وأسماء الفئات إلى JSON

```javascript
        const headers = {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData)
        };
```
- **السطر 142-145**: إعداد رؤوس HTTP - تحديد نوع المحتوى وطوله

```javascript
        const apiToken = process.env.HUGGINGFACE_API_TOKEN;
        if (apiToken) {
            headers['Authorization'] = `Bearer ${apiToken}`;
        }
```
- **السطر 148-151**: إضافة رمز API إذا كان موجوداً - هذا الرمز يحسن الأداء ويزيد من الحد الأقصى للطلبات

```javascript
        const options = {
            hostname: 'router.huggingface.co',
            path: '/hf-inference/models/facebook/bart-large-mnli',
            method: 'POST',
            headers: headers
        };
```
- **السطر 153-158**: إعداد خيارات الاتصال - تحديد عنوان الخادم والمسار ونوع الطلب

```javascript
        const req = https.request(options, (res) => {
            let data = '';
```
- **السطر 160-161**: إنشاء طلب HTTPS - بدء الاتصال بخادم Hugging Face

```javascript
            res.on('data', (chunk) => {
                data += chunk;
            });
```
- **السطر 163-165**: جمع البيانات الواردة - كل جزء من البيانات يتم إضافته إلى متغير `data`

```javascript
            res.on('end', () => {
                if (res.statusCode === 503) {
                    console.log('Primary model loading, trying fallback...');
                    return callFallbackAPI(text, labels)
                        .then(resolve)
                        .catch(reject);
                }
```
- **السطر 167-174**: معالجة نهاية الاستجابة - إذا كان النموذج الأساسي غير متاح (503)، يتم استخدام نموذج احتياطي

```javascript
                if (res.statusCode === 401 || res.statusCode === 403) {
                    return reject(new Error('Authentication required...'));
                }
```
- **السطر 176-178**: التحقق من أخطاء المصادقة - إذا كان هناك خطأ في المصادقة، يتم رفض الطلب

```javascript
                if (res.statusCode !== 200) {
                    let errorMsg = `AI API error: ${res.statusCode}`;
                    // ... معالجة الخطأ
                    return reject(new Error(errorMsg));
                }
```
- **السطر 180-189**: معالجة أخطاء أخرى - أي رمز حالة غير 200 يعتبر خطأ

```javascript
                try {
                    const jsonData = JSON.parse(data);
                    console.log('Raw AI API Response (primary model):', JSON.stringify(jsonData, null, 2));
                    resolve(jsonData);
                } catch (err) {
                    reject(new Error('Failed to parse AI response'));
                }
```
- **السطر 192-199**: تحليل الرد - تحويل البيانات من JSON إلى كائن JavaScript وإرجاعه

#### السطر 213-281: دالة `callFallbackAPI`
```javascript
function callFallbackAPI(text, labels) {
```
- **السطر 213**: دالة احتياطية - تستخدم نموذجاً أصغر وأسرع إذا فشل النموذج الأساسي

```javascript
            path: '/hf-inference/models/typeform/distilbert-base-uncased-mnli',
```
- **السطر 235**: استخدام نموذج احتياطي مختلف - هذا النموذج أصغر حجماً وأسرع في الاستجابة

#### السطر 284-429: دالة `processAIResponse`
```javascript
async function processAIResponse(aiData, categories, res, requestData = {}) {
```
- **السطر 284**: دالة لمعالجة رد الذكاء الاصطناعي - تأخذ البيانات من API والفئات من قاعدة البيانات

```javascript
        let labels, scores;
        
        if (Array.isArray(aiData) && aiData.length > 0 && aiData[0].label !== undefined) {
            labels = aiData.map(item => item.label);
            scores = aiData.map(item => item.score);
```
- **السطر 291-297**: التعامل مع تنسيقات مختلفة للرد - بعض النماذج ترجع مصفوفة من الكائنات، وأخرى ترجع كائناً بمصفوفات منفصلة

```javascript
        const bestLabel = labels[0];
        const bestScore = scores[0];
```
- **السطر 322-323**: اختيار أفضل نتيجة - أول عنصر في المصفوفة هو الأفضل (أعلى درجة)

```javascript
        let suggestedCategory = categories.find(
            cat => cat.name.toLowerCase() === bestLabel.toLowerCase()
        );
```
- **السطر 328-330**: البحث عن تطابق دقيق - محاولة العثور على فئة تطابق تماماً اسم الفئة المقترحة

```javascript
        if (!suggestedCategory) {
            suggestedCategory = categories.find(cat => {
                const catName = cat.name.toLowerCase();
                const label = bestLabel.toLowerCase();
                return catName.includes(label) || label.includes(catName);
            });
        }
```
- **السطر 333-341**: البحث عن تطابق جزئي - إذا لم يوجد تطابق دقيق، البحث عن فئة تحتوي على الكلمات المقترحة أو العكس

```javascript
        let confidence = 'low';
        if (bestScore >= 0.7) confidence = 'high';
        else if (bestScore >= 0.4) confidence = 'medium';
```
- **السطر 382-384**: تحديد مستوى الثقة - بناءً على درجة AI: 0.7 أو أكثر = عالي، 0.4-0.7 = متوسط، أقل = منخفض

```javascript
        let savedSuggestion = new AISuggestion({
            userID: requestData.userID,
            title: requestData.title || '',
            description: requestData.description || '',
            suggestedCategoryId: suggestedCategory._id,
            suggestedCategoryName: suggestedCategory.name,
            aiScore: bestScore,
            confidence: confidence,
            aiLabel: bestLabel,
            wasAccepted: null
        });
        await savedSuggestion.save();
```
- **السطر 392-403**: حفظ الاقتراح في قاعدة البيانات - يتم حفظ جميع التفاصيل لتتبع دقة الاقتراحات

```javascript
        res.json({
            suggestedCategoryId: suggestedCategory._id,
            suggestedCategoryName: suggestedCategory.name,
            confidence: confidence,
            aiScore: bestScore,
            aiLabel: bestLabel,
            suggestionId: savedSuggestion ? savedSuggestion._id : null
        });
```
- **السطر 411-418**: إرجاع النتيجة للواجهة الأمامية - يتم إرسال معرف الفئة المقترحة واسمها ومعلومات أخرى

---

## 2. ميزة إدارة الملاحظات من قبل المسؤولين (Admin Feedback Management)

### نظرة عامة
تسمح هذه الميزة للمسؤولين بعرض وإدارة جميع الملاحظات التي يرسلها المستخدمون، مع إمكانية التصفية حسب التقييم وحذف الملاحظات.

---

### الواجهة الأمامية (Frontend) - `AdminFeedback.js`

#### السطر 7-11: إعداد الحالات
```javascript
const [feedbacks, setFeedbacks] = useState([]);
const [allFeedbacks, setAllFeedbacks] = useState([]);
const [loading, setLoading] = useState(true);
const [filter, setFilter] = useState('all');
```
- **السطر 8-11**: تعريف الحالات - `feedbacks` للملاحظات المعروضة بعد التصفية، `allFeedbacks` لجميع الملاحظات (لإحصائيات دقيقة)، `loading` لحالة التحميل، `filter` لنوع التصفية (all, high, low)

#### السطر 13-15: جلب الملاحظات عند تغيير التصفية
```javascript
useEffect(() => {
    fetchFeedbacks();
}, [filter]);
```
- **السطر 13-15**: عند تغيير نوع التصفية، يتم إعادة جلب الملاحظات

#### السطر 17-61: دالة `fetchFeedbacks`
```javascript
const fetchFeedbacks = async () => {
    setLoading(true);
    try {
        const token = getCookie('auth-token') || getCookie('access_token');
        const response = await fetch('http://localhost:5000/feedback', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'auth-token': token
            },
            credentials: 'include'
        });
```
- **السطر 17-29**: بدء التحميل وإرسال طلب GET لجلب جميع الملاحظات من الخادم

```javascript
        let allData = Array.isArray(data) ? data : [];
        
        setAllFeedbacks(allData);
        
        let filteredData = [...allData];
        if (filter === 'high') {
            filteredData = filteredData.filter(f => f.rating >= 4);
        } else if (filter === 'low') {
            filteredData = filteredData.filter(f => f.rating <= 3);
        }
```
- **السطر 37-48**: حفظ جميع الملاحظات ثم تطبيق التصفية - إذا كان الفلتر "high" يتم عرض التقييمات 4-5، وإذا كان "low" يتم عرض 1-3

```javascript
        filteredData.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        setFeedbacks(filteredData);
```
- **السطر 51-53**: ترتيب الملاحظات حسب التاريخ (الأحدث أولاً) ثم حفظها في الحالة

#### السطر 63-92: دالة `handleDelete`
```javascript
const handleDelete = async (feedbackId) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) {
        return;
    }
```
- **السطر 63-66**: طلب تأكيد قبل الحذف - يظهر نافذة تأكيد للمسؤول

```javascript
    const response = await fetch(`http://localhost:5000/feedback/${feedbackId}`, {
        method: 'DELETE',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'auth-token': token
        },
        credentials: 'include'
    });
```
- **السطر 69-78**: إرسال طلب DELETE لحذف الملاحظة من الخادم

```javascript
    if (!response.ok) {
        throw new Error(data.message || 'Failed to delete feedback');
    }

    toast.success('Feedback deleted successfully');
    fetchFeedbacks();
```
- **السطر 82-87**: معالجة النجاح - إذا نجح الحذف، يتم إظهار رسالة نجاح وإعادة جلب الملاحظات

#### السطر 94-103: دالة `renderStars`
```javascript
const renderStars = (rating) => {
    return [1, 2, 3, 4, 5].map((star) => (
        <span
            key={star}
            className={`star ${star <= rating ? 'filled' : ''}`}
        >
            ★
        </span>
    ));
};
```
- **السطر 94-103**: عرض النجوم - رسم 5 نجوم وتلوينها حسب التقييم

#### السطر 116-121: دالة `getAverageRating`
```javascript
const getAverageRating = () => {
    if (allFeedbacks.length === 0) return '0.0';
    const sum = allFeedbacks.reduce((acc, f) => acc + f.rating, 0);
    return (sum / allFeedbacks.length).toFixed(1);
};
```
- **السطر 116-121**: حساب متوسط التقييم - جمع جميع التقييمات وقسمتها على عدد الملاحظات

#### السطر 147-166: أزرار التصفية
```javascript
<button
    className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
    onClick={() => setFilter('all')}
>
    All Feedbacks
</button>
<button
    className={`filter-btn ${filter === 'high' ? 'active' : ''}`}
    onClick={() => setFilter('high')}
>
    High Ratings (4-5)
</button>
<button
    className={`filter-btn ${filter === 'low' ? 'active' : ''}`}
    onClick={() => setFilter('low')}
>
    Low Ratings (1-3)
</button>
```
- **السطر 147-166**: أزرار التصفية - عند الضغط على زر، يتم تغيير نوع التصفية وإعادة جلب الملاحظات

#### السطر 181-215: عرض الملاحظات
```javascript
{feedbacks.map((feedback) => (
    <div key={feedback._id} className="feedback-card">
        <div className="feedback-card-header">
            <div className="feedback-user-info">
                <h5 className="username">{feedback.username}</h5>
                <p className="user-email">{feedback.email}</p>
                <p className="feedback-date">
                    <i className="fas fa-clock"></i> {formatDate(feedback.date)}
                </p>
            </div>
            <div className="feedback-rating-section">
                <div className="rating-display">
                    {renderStars(feedback.rating)}
                </div>
                <span className="rating-value">{feedback.rating}/5</span>
            </div>
        </div>
        <div className="feedback-message">
            <p>{feedback.message}</p>
        </div>
        <div className="feedback-actions">
            <button
                className="btn btn-danger btn-sm delete-btn"
                onClick={() => handleDelete(feedback._id)}
            >
                <i className="fas fa-trash"></i> Delete
            </button>
        </div>
    </div>
))}
```
- **السطر 181-215**: عرض كل ملاحظة - يتم عرض معلومات المستخدم والتقييم والرسالة وزر الحذف

---

### الخادم (Backend) - `feedback.js`

#### السطر 74-81: مسار جلب جميع الملاحظات (للمسؤولين)
```javascript
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const feedbacks = await Feedback.find().sort({ date: -1 });
        res.json(feedbacks || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 74-81**: جلب جميع الملاحظات - يتطلب صلاحيات مسؤول (`verifyAdmin`)، يتم جلب جميع الملاحظات وترتيبها حسب التاريخ (الأحدث أولاً)

#### السطر 124-134: مسار حذف الملاحظة
```javascript
router.delete('/:id', verifyAdmin, async (req, res) => {
    try {
        const deletedFeedback = await Feedback.findByIdAndDelete(req.params.id);
        if (!deletedFeedback) {
            return res.status(404).json({ message: 'Feedback not found' });
        }
        res.json({ message: 'Feedback deleted successfully', feedback: deletedFeedback });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 124-134**: حذف الملاحظة - يتطلب صلاحيات مسؤول، يتم البحث عن الملاحظة وحذفها من قاعدة البيانات

---

### نموذج قاعدة البيانات - `Feedback.js`

```javascript
const FeedbackSchema = mongoose.Schema({
    userID: {
        type: String,
        required: true,
    },
    username: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    message: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 2000,
    },
    date: {
        type: Date,
        default: Date.now
    }
});
```
- **شرح الحقول**:
  - `userID`: معرف المستخدم الذي أرسل الملاحظة
  - `username`: اسم المستخدم
  - `email`: البريد الإلكتروني للمستخدم
  - `rating`: التقييم (من 1 إلى 5)
  - `message`: نص الملاحظة (10-2000 حرف)
  - `date`: تاريخ الإرسال (يتم تعيينه تلقائياً)

---

## 3. ميزة الإبلاغ عن المنشورات (Reports Feature)

### نظرة عامة
تسمح هذه الميزة للمستخدمين بالإبلاغ عن المنشورات غير المناسبة، وتمكن المسؤولين من مراجعة هذه البلاغات واتخاذ الإجراءات المناسبة.

---

### الواجهة الأمامية (Frontend) - `Reports.js`

#### السطر 10-13: إعداد الحالات
```javascript
const [reports, setReports] = useState([]);
const [loading, setLoading] = useState(true);
const [filter, setFilter] = useState('pending');
```
- **السطر 11-13**: تعريف الحالات - `reports` للبلاغات المعروضة، `loading` لحالة التحميل، `filter` لنوع التصفية (pending, all, resolved, ignored)

#### السطر 22-26: جلب البلاغات عند تغيير التصفية
```javascript
useEffect(() => {
    if (userIsAdmin) {
        fetchReports();
    }
}, [filter, userIsAdmin]);
```
- **السطر 22-26**: عند تغيير التصفية أو عند تحميل الصفحة، يتم جلب البلاغات (فقط للمسؤولين)

#### السطر 29-53: الاستماع لتحديثات WebSocket
```javascript
useEffect(() => {
    if (!userIsAdmin) return;

    const handleNewReport = (data) => {
        console.log('New report received:', data);
        fetchReports();
    };

    on('admin:newReport', handleAdminNewReport);
    on('notification:new', handleNewReport);

    return () => {
        off('admin:newReport', handleAdminNewReport);
        off('notification:new', handleNewReport);
    };
}, [userIsAdmin, on, off]);
```
- **السطر 29-53**: الاستماع لتحديثات فورية - عند وصول بلاغ جديد، يتم تحديث القائمة تلقائياً دون الحاجة لإعادة تحميل الصفحة

#### السطر 55-92: دالة `fetchReports`
```javascript
const fetchReports = async () => {
    try {
        const token = getCookie('auth-token');
        const endpoint = filter === 'pending'
            ? '/reports/pending'
            : '/reports';

        const response = await fetch(`http://localhost:5000${endpoint}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'auth-token': token
            },
            credentials: 'include'
        });
```
- **السطر 55-70**: جلب البلاغات - إذا كان الفلتر "pending" يتم استخدام مسار `/reports/pending`، وإلا يتم استخدام `/reports`

```javascript
        const filteredData = filter === 'all'
            ? data
            : data.filter(report =>
                filter === 'pending' ? report.status === 'pending' :
                    filter === 'resolved' ? report.status === 'resolved' :
                        filter === 'ignored' ? report.status === 'ignored' : true
            );
        setReports(filteredData);
```
- **السطر 75-82**: تطبيق التصفية - تصفية البلاغات حسب الحالة المطلوبة

#### السطر 94-122: دالة `handleDeletePost`
```javascript
const handleDeletePost = async (reportId, postId) => {
    if (!window.confirm('Are you sure you want to delete this reported post? This action cannot be undone.')) {
        return;
    }
```
- **السطر 94-97**: طلب تأكيد قبل حذف المنشور - يظهر نافذة تأكيد لأن الحذف نهائي

```javascript
    const response = await fetch(`http://localhost:5000/reports/delete-post/${postId}`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'auth-token': token
        },
        credentials: 'include'
    });
```
- **السطر 100-109**: إرسال طلب POST لحذف المنشور - يتم إرسال معرف المنشور إلى الخادم

```javascript
    if (response.ok) {
        alert('Post deleted successfully!');
        fetchReports();
    }
```
- **السطر 111-114**: معالجة النجاح - إذا نجح الحذف، يتم إظهار رسالة وإعادة جلب البلاغات

#### السطر 124-153: دالة `handleIgnoreReport`
```javascript
const handleIgnoreReport = async (reportId) => {
    if (!window.confirm('Are you sure you want to ignore this report?')) {
        return;
    }
```
- **السطر 124-127**: طلب تأكيد قبل تجاهل البلاغ

```javascript
    const response = await fetch(`http://localhost:5000/reports/${reportId}`, {
        method: 'PATCH',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'auth-token': token
        },
        credentials: 'include',
        body: JSON.stringify({ status: 'ignored' })
    });
```
- **السطر 130-140**: إرسال طلب PATCH لتغيير حالة البلاغ إلى "ignored"

#### السطر 155-164: دالة `getReasonLabel`
```javascript
const getReasonLabel = (reason) => {
    const labels = {
        'spam': 'Spam or misleading',
        'inappropriate': 'Inappropriate content',
        'scam': 'Suspected scam',
        'duplicate': 'Duplicate post',
        'other': 'Other'
    };
    return labels[reason] || reason;
};
```
- **السطر 155-164**: تحويل رمز السبب إلى نص واضح - تحويل الأكواد مثل "spam" إلى "Spam or misleading"

#### السطر 196-221: أزرار التصفية
```javascript
<button
    className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
    onClick={() => setFilter('pending')}
>
    Pending
</button>
<button
    className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
    onClick={() => setFilter('all')}
>
    All
</button>
```
- **السطر 196-221**: أزرار التصفية - تصفية البلاغات حسب الحالة (pending, all, resolved, ignored)

#### السطر 237-300: عرض البلاغات
```javascript
{reports.map((report) => (
    <div key={report._id} className={`report-card status-${report.status}`}>
        <div className="report-card-header">
            <div className="report-status">
                {getStatusBadge(report.status)}
            </div>
            <div className="report-date">
                <i className="fas fa-clock"></i> {new Date(report.date).toLocaleString()}
            </div>
        </div>

        <div className="report-body">
            <div className="report-post-preview">
                <img
                    src={`http://localhost:5000/public/${report.postImage}`}
                    alt={report.postTitle}
                    className="report-post-image"
                />
                <div className="report-post-info">
                    <h4 className="report-post-title">{report.postTitle}</h4>
                    <Link to={`/admin/post/${report.postID}`}>
                        <i className="fas fa-external-link-alt"></i> View Post
                    </Link>
                </div>
            </div>

            <div className="report-details">
                <div className="report-detail-item">
                    <strong>Reported by:</strong> {report.reporterUsername}
                </div>
                <div className="report-detail-item">
                    <strong>Reason:</strong> {getReasonLabel(report.reason)}
                </div>
                {report.description && (
                    <div className="report-detail-item">
                        <strong>Description:</strong>
                        <p className="report-description">{report.description}</p>
                    </div>
                )}
            </div>
        </div>

        {report.status === 'pending' && (
            <div className="report-actions">
                <button
                    className="btn btn-danger"
                    onClick={() => handleDeletePost(report._id, report.postID)}
                >
                    <i className="fas fa-trash"></i> Delete Post
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleIgnoreReport(report._id)}
                >
                    <i className="fas fa-times"></i> Ignore Report
                </button>
            </div>
        )}
    </div>
))}
```
- **السطر 237-300**: عرض كل بلاغ - يتم عرض حالة البلاغ وتاريخه وصورة المنشور واسم المبلغ والسبب والوصف. إذا كان البلاغ "pending" يتم عرض أزرار الحذف والتجاهل

---

### الخادم (Backend) - `reports.js`

#### السطر 9-17: مسار جلب جميع البلاغات
```javascript
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find().sort({ date: -1 });
        res.json(reports || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 9-17**: جلب جميع البلاغات - يتطلب صلاحيات مسؤول، يتم ترتيبها حسب التاريخ (الأحدث أولاً)

#### السطر 19-27: مسار جلب البلاغات المعلقة
```javascript
router.get('/pending', verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find({ status: 'pending' }).sort({ date: -1 });
        res.json(reports || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 19-27**: جلب البلاغات المعلقة فقط - تصفية البلاغات التي حالتها "pending"

#### السطر 39-50: مسار التحقق من وجود بلاغ
```javascript
router.get('/check/:postId/:userId', verify, async (req, res) => {
    try {
        const existingReport = await Report.findOne({
            postID: req.params.postId,
            reporterID: req.params.userId
        });
        res.json({ reported: !!existingReport });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 39-50**: التحقق من وجود بلاغ - للتحقق من أن المستخدم لم يبلغ عن نفس المنشور من قبل

#### السطر 52-109: مسار إنشاء بلاغ جديد
```javascript
router.post('/', verify, async (req, res) => {
    try {
        const required = ['postID', 'postTitle', 'postImage', 'reporterID', 'reporterUsername', 'reason'];
        for (const field of required) {
            if (!req.body[field]) {
                return res.status(400).json({ message: `Missing field: ${field}` });
            }
        }
```
- **السطر 52-60**: التحقق من وجود جميع الحقول المطلوبة

```javascript
        const existingReport = await Report.findOne({
            postID: req.body.postID,
            reporterID: req.body.reporterID
        });

        if (existingReport) {
            return res.status(400).json({ message: 'You have already reported this post' });
        }
```
- **السطر 62-70**: التحقق من عدم وجود بلاغ سابق - منع الإبلاغ المتكرر عن نفس المنشور

```javascript
        const report = new Report({
            postID: req.body.postID,
            postTitle: req.body.postTitle,
            postImage: req.body.postImage,
            reporterID: req.body.reporterID,
            reporterUsername: req.body.reporterUsername,
            reason: req.body.reason,
            description: req.body.description || ''
        });

        const savedReport = await report.save();
```
- **السطر 72-82**: إنشاء وحفظ البلاغ - حفظ جميع البيانات في قاعدة البيانات

```javascript
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            await sendNotificationToAdmins({
                type: 'new_report',
                title: 'New Post Report',
                message: `User ${req.body.reporterUsername} reported post "${req.body.postTitle}"`,
                data: {
                    reportId: savedReport._id,
                    postId: req.body.postID,
                    reporterUsername: req.body.reporterUsername,
                    reason: req.body.reason,
                    description: req.body.description || ''
                }
            }, io, onlineUsers);
        } catch (notificationError) {
            console.error('Error sending admin notification:', notificationError);
        }
```
- **السطر 84-103**: إرسال إشعار للمسؤولين - عند إنشاء بلاغ جديد، يتم إرسال إشعار فوري لجميع المسؤولين المتصلين

#### السطر 111-163: مسار تحديث حالة البلاغ
```javascript
router.patch('/:id', verifyAdmin, async (req, res) => {
    try {
        const updateFields = {
            status: req.body.status
        };

        const updatedReport = await Report.findByIdAndUpdate(
            req.params.id,
            { $set: updateFields },
            { new: true }
        );
```
- **السطر 111-122**: تحديث حالة البلاغ - تغيير الحالة إلى "resolved" أو "ignored"

```javascript
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            let message = '';
            if (req.body.status === 'ignored') {
                message = `Your report for post "${updatedReport.postTitle}" has been reviewed and ignored.`;
            } else if (req.body.status === 'resolved') {
                message = `Your report for post "${updatedReport.postTitle}" has been resolved.`;
            }

            if (message) {
                await sendNotification({
                    recipientID: updatedReport.reporterID,
                    recipientUsername: updatedReport.reporterUsername,
                    type: 'report_action',
                    title: 'Report Update',
                    message: message,
                    data: {
                        reportId: updatedReport._id,
                        postId: updatedReport.postID,
                        status: req.body.status,
                        postTitle: updatedReport.postTitle
                    }
                }, io, onlineUsers);
            }
        } catch (notificationError) {
            console.error('Error sending user notification:', notificationError);
        }
```
- **السطر 128-157**: إرسال إشعار للمبلغ - عند تحديث حالة البلاغ، يتم إرسال إشعار للمستخدم الذي أبلغ عن المنشور

#### السطر 165-176: مسار حذف البلاغ
```javascript
router.delete('/:id', verifyAdmin, async (req, res) => {
    try {
        const deletedReport = await Report.findByIdAndDelete(req.params.id);
        if (!deletedReport) {
            return res.status(404).json({ message: 'Report not found' });
        }
        res.json({ message: 'Report deleted successfully', report: deletedReport });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});
```
- **السطر 165-176**: حذف البلاغ - يتطلب صلاحيات مسؤول، يتم البحث عن البلاغ وحذفه

#### السطر 178-231: مسار حذف المنشور
```javascript
router.post('/delete-post/:postId', verifyAdmin, async (req, res) => {
    try {
        const deletedPost = await Post.findByIdAndDelete(req.params.postId);
        
        if (!deletedPost) {
            return res.status(404).json({ message: 'Post not found' });
        }

        const pendingReports = await Report.find({ 
            postID: req.params.postId, 
            status: 'pending' 
        });

        await Report.updateMany(
            { postID: req.params.postId, status: 'pending' },
            { $set: { status: 'resolved' } }
        );
```
- **السطر 178-198**: حذف المنشور وتحديث البلاغات - عند حذف منشور، يتم تحديث جميع البلاغات المعلقة المتعلقة به إلى "resolved"

```javascript
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            for (const report of pendingReports) {
                await sendNotification({
                    recipientID: report.reporterID,
                    recipientUsername: report.reporterUsername,
                    type: 'report_action',
                    title: 'Report Update',
                    message: `Your report for post "${report.postTitle}" has been resolved - the post has been deleted.`,
                    data: {
                        reportId: report._id,
                        postId: report.postID,
                        status: 'resolved',
                        postTitle: report.postTitle
                    }
                }, io, onlineUsers);
            }
        } catch (notificationError) {
            console.error('Error sending user notifications for deleted post:', notificationError);
        }
```
- **السطر 200-222**: إرسال إشعارات للمبلغين - عند حذف منشور، يتم إرسال إشعار لجميع المستخدمين الذين أبلغوا عنه

---

### نموذج قاعدة البيانات - `Report.js`

```javascript
const ReportSchema = mongoose.Schema({
    postID: {
        type: String,
        required: true,
    },
    postTitle: {
        type: String,
        required: true,
    },
    postImage: {
        type: String,
        required: true,
    },
    reporterID: {
        type: String,
        required: true,
    },
    reporterUsername: {
        type: String,
        required: true,
    },
    reason: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['pending', 'resolved', 'ignored'],
        default: 'pending'
    },
    date: {
        type: Date,
        default: Date.now
    }
});
```
- **شرح الحقول**:
  - `postID`: معرف المنشور المبلغ عنه
  - `postTitle`: عنوان المنشور
  - `postImage`: صورة المنشور
  - `reporterID`: معرف المستخدم الذي أبلغ
  - `reporterUsername`: اسم المستخدم الذي أبلغ
  - `reason`: سبب البلاغ (spam, inappropriate, scam, duplicate, other)
  - `description`: وصف إضافي للبلاغ (اختياري)
  - `status`: حالة البلاغ (pending, resolved, ignored)
  - `date`: تاريخ البلاغ (يتم تعيينه تلقائياً)

---

## ملخص

### ميزة اختيار الفئة بالذكاء الاصطناعي:
1. المستخدم يكتب العنوان والوصف
2. يضغط على زر "AI Suggest"
3. الواجهة الأمامية ترسل البيانات إلى الخادم
4. الخادم يرسل البيانات إلى Hugging Face API
5. API يرجع الفئة المقترحة مع درجة الثقة
6. الخادم يطابق الفئة مع قاعدة البيانات
7. يتم حفظ الاقتراح وإرجاعه للواجهة الأمامية
8. الواجهة الأمامية تعرض الفئة المقترحة

### ميزة إدارة الملاحظات من قبل المسؤولين:
1. المسؤول يفتح صفحة إدارة الملاحظات
2. الواجهة الأمامية تجلب جميع الملاحظات من الخادم
3. يمكن للمسؤول تصفية الملاحظات حسب التقييم (عالي/منخفض/الكل)
4. يتم عرض متوسط التقييم وعدد الملاحظات
5. يمكن للمسؤول حذف أي ملاحظة
6. عند الحذف، يتم إرسال طلب DELETE إلى الخادم
7. الخادم يحذف الملاحظة من قاعدة البيانات

### ميزة الإبلاغ عن المنشورات:
1. المستخدم يبلغ عن منشور غير مناسب
2. الواجهة الأمامية ترسل البلاغ إلى الخادم
3. الخادم يتحقق من عدم وجود بلاغ سابق
4. يحفظ البلاغ في قاعدة البيانات
5. يرسل إشعار فوري لجميع المسؤولين
6. المسؤول يفتح صفحة البلاغات
7. يمكنه تصفية البلاغات حسب الحالة (pending, resolved, ignored)
8. يمكنه حذف المنشور أو تجاهل البلاغ
9. عند اتخاذ إجراء، يتم إرسال إشعار للمستخدم الذي أبلغ

---

**ملاحظة**: جميع الأكواد موثقة بالعربية لسهولة الفهم. إذا كان لديك أي أسئلة، يرجى الرجوع إلى الكود الأصلي في الملفات المذكورة.

