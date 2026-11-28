const express = require("express");
const cors = require("cors");
const multer = require("multer");
const Joi = require("joi");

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

let guides = [
    {
        "_id": 1,
        "title": "Pre-Game Fuel",
        "category": "Nutrition",
        "description": "Choose carbohydrates and lean protein before practice or competition for steady energy.",
        "best_time": "Two to three hours before activity",
        "main_image": "images/pre-game-fuel.jpg"
    },
    {
        "_id": 2,
        "title": "Recovery Nutrition",
        "category": "Nutrition",
        "description": "Eat a balanced meal with protein and carbohydrates after a workout to support recovery.",
        "best_time": "Within two hours after activity",
        "main_image": "images/recovery-meal.jpg"
    },
    {
        "_id": 3,
        "title": "Breakfast Fuel",
        "category": "Meals",
        "description": "Start busy mornings with a breakfast that includes protein, fruit, and whole grains.",
        "best_time": "Before morning classes or workouts",
        "main_image": "images/breakfast.jpg"
    },
    {
        "_id": 4,
        "title": "Smart Snacks",
        "category": "Meals",
        "description": "Keep easy snacks available between classes to maintain your energy throughout the day.",
        "best_time": "Between meals or before practice",
        "main_image": "images/snacks.jpg"
    },
    {
        "_id": 5,
        "title": "Hydration Basics",
        "category": "Hydration",
        "description": "Drink water regularly throughout the day instead of waiting until you feel thirsty.",
        "best_time": "All day",
        "main_image": "images/hydration.jpg"
    },
    {
        "_id": 6,
        "title": "Balanced Lunch",
        "category": "Meals",
        "description": "Build a lunch with carbohydrates, protein, vegetables, and healthy fats.",
        "best_time": "Midday",
        "main_image": "images/balanced-lunch.jpg"
    },
    {
        "_id": 7,
        "title": "Dinner for Recovery",
        "category": "Recovery",
        "description": "A balanced dinner helps restore energy after a long day of classes and training.",
        "best_time": "After evening practice",
        "main_image": "images/dinner.jpg"
    },
    {
        "_id": 8,
        "title": "Smoothie Recovery",
        "category": "Recovery",
        "description": "A fruit and protein smoothie is a quick option when you need recovery nutrition on the go.",
        "best_time": "After a workout",
        "main_image": "images/smoothie.jpg"
    }
];

// keeps ids unique even after a guide is deleted
let nextId = guides.length + 1;

app.get("/api/fitness", (req, res) => {
    res.send(guides);
});

app.post("/api/fitness", upload.single("image"), (req, res) => {
    const result = validateGuide(req.body);

    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const guide = {
        _id: nextId,
        title: req.body.title,
        category: req.body.category,
        description: req.body.description,
        best_time: req.body.best_time,
        main_image: req.file
            ? `images/${req.file.filename}`
            : "images/pre-game-fuel.jpg"
    };

    guides.push(guide);
    nextId++;

    res.status(201).send(guide);
});

app.put("/api/fitness/:id", upload.single("image"), (req, res) => {
    const index = guides.findIndex((guide) => guide._id === parseInt(req.params.id));

    if (index === -1) {
        res.status(404).send("That guide could not be found.");
        return;
    }

    const result = validateGuide(req.body);

    if (result.error) {
        res.status(400).send(result.error.details[0].message);
        return;
    }

    const guide = guides[index];
    guide.title = req.body.title;
    guide.category = req.body.category;
    guide.description = req.body.description;
    guide.best_time = req.body.best_time;

    // only replace the image if a new one was uploaded
    if (req.file) {
        guide.main_image = `images/${req.file.filename}`;
    }

    res.status(200).send(guide);
});

app.delete("/api/fitness/:id", (req, res) => {
    const index = guides.findIndex((guide) => guide._id === parseInt(req.params.id));

    if (index === -1) {
        res.status(404).send("That guide could not be found.");
        return;
    }

    const deletedGuide = guides[index];
    guides.splice(index, 1);

    res.status(200).send(deletedGuide);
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

app.listen(port, () => {
    console.log("Server is running");
});