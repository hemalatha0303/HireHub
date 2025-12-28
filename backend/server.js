const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// CORS configuration for port 3001
app.use(cors({
    origin: 'http://localhost:3000', 
    methods: ['GET', 'POST'],
    credentials: true
}));

app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) { fs.mkdirSync(uploadDir); }
app.use('/uploads', express.static(uploadDir));

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

// Configure multer storage to preserve file extensions
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage: storage });

async function run() {
    try {
        await client.connect();
        const db = client.db('hirehub');
        const collection = db.collection('jobpostings');
        console.log("Connected to MongoDB");

        // GET all jobs
        app.get('/api/jobpostings', async (req, res) => {
            const postings = await collection.find({}).toArray();
            res.json(postings);
        });

        // POST apply (The route that was returning 404)
        app.post('/api/apply/:id', upload.single('resume'), async (req, res) => {
            try {
                const jobId = req.params.id;
                const { name, branch, rollno } = req.body;
                
                if (!req.file) {
                    return res.status(400).json({ success: false, message: "No file uploaded" });
                }

                const resumeUrl = `http://localhost:5000/uploads/${req.file.filename}`;
                const newStudent = { name, branch, rollno, resumeUrl };

                // Update the document and increment the submitted count
                const result = await collection.updateOne(
                    { _id: new ObjectId(jobId) },
                    { 
                        $push: { students: newStudent },
                        $inc: { "stats.submitted": 1 } 
                    }
                );

                res.json({ success: true, student: newStudent });
            } catch (err) {
                console.error(err);
                res.status(500).json({ success: false, message: err.message });
            }
        });

        app.listen(5000, () => console.log('Backend running on port 5000'));
    } catch (err) { console.error(err); }
}
run();