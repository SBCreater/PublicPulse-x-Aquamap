// 1. Import our packages
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const multer = require('multer'); // For file uploads
const cloudinary = require('cloudinary').v2; // The Cloudinary driver
const fs = require('fs'); // *** NEW: Import File System module ***
const dotenv = require('dotenv');

dotenv.config();

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET,
    secure: true
});

// 2. Set up the app
const app = express();
const PORT = 5000;

// *** NEW: Create 'uploads' folder if it doesn't exist ***
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}



// 3. Set up middleware
app.use(cors());
app.use(express.json());

// 4. Connect to MongoDB
const MONGO_URI = "mongodb+srv://V1ko:b1UU6WWCmJFMjFYN@cluster0.xfldk6c.mongodb.net/problem";
mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Successfully connected to MongoDB!"))
    .catch((error) => console.log("❌ Error connecting to MongoDB:", error));


// 6. --- CONFIGURE FILE STORAGE ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});

// 7. --- INITIALIZE MULTER ---
const upload = multer({ storage: storage });

// --- MODELS (Blueprints) ---
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

const problemSchema = new mongoose.Schema({
    ticketId: { type: String, required: true, unique: true },
    topic: { type: String, required: true },
    problemDescription: { type: String, required: true },
    locationAddress: { type: String },
    latitude: { type: String },
    longitude: { type: String },
    mediaUrl: { type: String },
    mediaPublicId: { type: String },
    status: { type: String, default: 'Open' },
    progress: { type: String, default: 'Open' }
}, { timestamps: true });

const Problem = mongoose.model('Problem', problemSchema);

// --- HELPER FUNCTION ---
function generateTicketId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01289';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result.slice(0, 3) + '-' + result.slice(3, 6);
}

// --- API ROUTES ---
app.get('/', (req, res) => res.send('Hello from your Hackathon Backend!'));

// --- AUTH ROUTES ---
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password } = req.body;
        const existingUser = await User.findOne({ email: email });
        if (existingUser) return res.status(409).json({ message: 'Email already taken' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: 'User created successfully!' });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email });
        if (!user) return res.status(404).json({ message: 'User not found.' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid password.' });

        res.status(200).json({
            message: 'Login successful!',
            userId: user._id,
            email: user.email
        });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- PROBLEM SUBMIT ROUTE ---
app.post('/api/problems', upload.single('mediaFile'), async (req, res) => {
    try {
        const { topic, problemDescription, locationAddress, latitude, longitude } = req.body;
        const ticketId = generateTicketId();

        let mediaUrl = null;
        let mediaPublicId = null;

        if (req.file) {
            
            // --- MODIFICATION HERE ---
            // This object now includes the transformation by default.
            // Cloudinary will apply it to relevant files (images/videos)
            // and ignore it for others (like PDFs).
            let uploadOptions = {
                folder: 'problem-submissions',
                resource_type: 'auto',
                transformation: [{ effect: "blur_faces", strength: 1000 }]
            };
            // --- END OF MODIFICATION ---

            try {
                const result = await cloudinary.uploader.upload(req.file.path, uploadOptions);
                mediaUrl = result.secure_url;
                mediaPublicId = result.public_id;
            } catch (uploadError) {
                console.error("Cloudinary upload failed:", uploadError);
            }

            // Clean up the temporary file from the 'uploads' folder
            fs.unlinkSync(req.file.path);
        }

        const newProblem = new Problem({
            ticketId,
            topic,
            problemDescription,
            locationAddress,
            latitude,
            longitude,
            mediaUrl,
            mediaPublicId
        });

        await newProblem.save();
        res.status(201).json({ message: 'Problem submitted successfully!', ticketId });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- FIND TICKET ROUTE ---
app.get('/api/problems/:ticketId', async (req, res) => {
    try {
        const problem = await Problem.findOne({ ticketId: req.params.ticketId.toUpperCase() });
        if (!problem) return res.status(404).json({ message: 'Ticket not found' });
        res.status(200).json(problem);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- UPDATE STATUS ---
app.patch('/api/problems/:ticketId/status', async (req, res) => {
    try {
        const { status } = req.body;
        if (!status) return res.status(400).json({ message: "No status provided." });

        const updated = await Problem.findOneAndUpdate(
            { ticketId: req.params.ticketId.toUpperCase() },
            { status },
            { new: true }
        );

        if (!updated) return res.status(404).json({ message: "Ticket not found." });
        res.status(200).json(updated);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- GET ALL PROBLEMS ---
app.get('/api/problems', async (req, res) => {
    try {
        const problems = await Problem.find({}).sort({ createdAt: -1 });
        res.status(200).json(problems);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- UPDATE PROGRESS ---
app.patch('/api/problems/:ticketId/progress', async (req, res) => {
    try {
        const { progress } = req.body;
        if (!progress) return res.status(400).json({ message: "No progress provided." });

        const updated = await Problem.findOneAndUpdate(
            { ticketId: req.params.ticketId.toUpperCase() },
            { progress },
            { new: true }
        );

        if (!updated) return res.status(44).json({ message: "Ticket not found." });
        res.status(200).json(updated);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// --- Start server ---
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});