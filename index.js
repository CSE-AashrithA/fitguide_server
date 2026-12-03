require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const Joi = require("joi");
const mongoose = require("mongoose");
const connectToDatabase = require("./db");

const app = express();

app.use(express.static("public"));
app.use(express.json());
app.use(cors());

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./public/images/");
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});

const upload = multer({ storage: storage });

const guideSchema = new mongoose.Schema({
    title: String,
    category: String,
    description: String,
    best_time: String,
    main_image: String
});

const Guide = mongoose.model("Guide", guideSchema);

// starting guides that get added if the database is empty
const defaultGuides = [
    {
        "title": "Pre-Game Fuel",
        "category": "Nutrition",
        "description": "Choose carbohydrates and lean protein before practice or competition for steady energy.",
        "best_time": "Two to three hours before activity",
        "main_image": "images/pre-game-fuel.jpg"
    },
    {
        "title": "Recovery Nutrition",
        "category": "Nutrition",
        "description": "Eat a balanced meal with protein and carbohydrates after a workout to support recovery.",
        "best_time": "Within two hours after activity",
        "main_image": "images/recovery-meal.jpg"
    },
    {
        "title": "Breakfast Fuel",
        "category": "Meals",
        "description": "Start busy mornings with a breakfast that includes protein, fruit, and whole grains.",
        "best_time": "Before morning classes or workouts",
        "main_image": "images/breakfast.jpg"
    },
    {
        "title": "Smart Snacks",
        "category": "Meals",
        "description": "Keep easy snacks available between classes to maintain your energy throughout the day.",
        "best_time": "Between meals or before practice",
        "main_image": "images/snacks.jpg"
    },
    {
        "title": "Hydration Basics",
        "category": "Hydration",
        "description": "Drink water regularly throughout the day instead of waiting until you feel thirsty.",
        "best_time": "All day",
        "main_image": "images/hydration.jpg"
    },
    {
        "title": "Balanced Lunch",
        "category": "Meals",
        "description": "Build a lunch with carbohydrates, protein, vegetables, and healthy fats.",
        "best_time": "Midday",
        "main_image": "images/balanced-lunch.jpg"
    },
    {
        "title": "Dinner for Recovery",
        "category": "Recovery",
        "description": "A balanced dinner helps restore energy after a long day of classes and training.",
        "best_time": "After evening practice",
        "main_image": "images/dinner.jpg"
    },
    {
        "title": "Smoothie Recovery",
        "category": "Recovery",
        "description": "A fruit and protein smoothie is a quick option when you need recovery nutrition on the go.",
        "best_time": "After a workout",
        "main_image": "images/smoothie.jpg"
    }
];

// adds the starting guides the first time the server connects
const addDefaultGuides = async () => {
    const count = await Guide.countDocuments();

    if (count === 0) {
        await Guide.insertMany(defaultGuides);
        console.log("Added the default guides to the database");
    }
};

app.get("/api/fitness", async (req, res) => {
    const guides = await Guide.find();
    res.send(guides);
});

app.post("/api/fitness", upload.single("image"), async (req, res) => {
    const result = validateGuide(req.body);

    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const guide = new Guide({
        title: req.body.title,
        category: req.body.category,
        description: req.body.description,
        best_time: req.body.best_time,
        main_image: req.file
            ? `images/${req.file.filename}`
            : "images/pre-game-fuel.jpg"
    });

    const newGuide = await guide.save();
    res.status(201).send(newGuide);
});

app.put("/api/fitness/:id", upload.single("image"), async (req, res) => {
    const result = validateGuide(req.body);

    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const changes = {
        title: req.body.title,
        category: req.body.category,
        description: req.body.description,
        best_time: req.body.best_time
    };

    // only replace the image if a new one was uploaded
    if (req.file) {
        changes.main_image = `images/${req.file.filename}`;
    }

    try {
        const guide = await Guide.findByIdAndUpdate(req.params.id, changes, { returnDocument: "after" });

        if (!guide) {
            res.status(404).send("That guide could not be found.");
            return;
        }

        res.status(200).send(guide);
    } catch {
        res.status(404).send("That guide could not be found.");
    }
});

app.delete("/api/fitness/:id", async (req, res) => {
    try {
        const guide = await Guide.findByIdAndDelete(req.params.id);

        if (!guide) {
            res.status(404).send("That guide could not be found.");
            return;
        }

        res.status(200).send(guide);
    } catch {
        res.status(404).send("That guide could not be found.");
    }
});

const validateGuide = (guide) => {
    const schema = Joi.object({
        title: Joi.string().trim().min(3).required(),
        category: Joi.string()
            .valid("Nutrition", "Meals", "Hydration", "Recovery")
            .required(),
        description: Joi.string().trim().min(10).required(),
        best_time: Joi.string().trim().min(2).required()
    });

    return schema.validate(guide);
};

const port = process.env.PORT || 3000;

connectToDatabase()
    .then(async () => {
        await addDefaultGuides();

        app.listen(port, () => {
            console.log("Server is running");
        });
    })
    .catch((error) => {
        console.error("Could not connect to MongoDB", error);
    });
