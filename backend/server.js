const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const multer = require("multer");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

mongoose
  .connect("mongodb://127.0.0.1:27017/school")
  .then(() => console.log("DB Connected"))
  .catch((err) => console.log(err));
  const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() + path.extname(file.originalname)
    );
  },
});

const upload = multer({ storage });

// Models
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    name: String,
    email: String,
    password: String,
  })
);

const Student = mongoose.model(
  "Student",
  new mongoose.Schema({
    name: String,
    className: String,
    totalFee: Number,
    photo: String,
  })
);

const Fee = mongoose.model(
  "Fee",
  new mongoose.Schema({
    studentId: String,
    amount: Number,
    mode: {
      type: String,
      default: "Cash",
    },
    date: {
      type: Date,
      default: Date.now,
    },
  })
);

const Attendance = mongoose.model(
  "Attendance",
  new mongoose.Schema({
    studentId: String,
    status: String,
    date: {
      type: Date,
      default: Date.now,
    },
  })
);

// Test
app.get("/", (req, res) => {
  res.send("Server Working");
});

// Register
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(400).json({
      message: "User already exists",
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = new User({
    name,
    email,
    password: hashedPassword,
  });

  await user.save();

  res.json({
    message: "Register successful",
  });
});

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(400).json({
      message: "User not found",
    });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(400).json({
      message: "Invalid password",
    });
  }

  const token = jwt.sign(
    { id: user._id },
    "schoolsecretkey"
  );

  res.json({
    message: "Login successful",
    token,
    user,
  });
});

// Students
app.get("/students", async (req, res) => {
  const students = await Student.find();
  res.json(students);
});

app.post("/students", upload.single("photo"), async (req, res) => {
  const student = new Student({
  name: req.body.name,
  className: req.body.className,
  totalFee: Number(req.body.totalFee),
  photo: req.file
    ? `http://localhost:5000/uploads/${req.file.filename}`
    : "",
});

  await student.save();

  res.json(student);
});

app.put("/students/:id", async (req, res) => {
  const updated = await Student.findByIdAndUpdate(
    req.params.id,
    {
      name: req.body.name,
      className: req.body.className,
      totalFee: Number(req.body.totalFee),
    },
    { new: true }
  );

  res.json(updated);
});

app.delete("/students/:id", async (req, res) => {
  await Student.findByIdAndDelete(req.params.id);

  await Fee.deleteMany({
    studentId: req.params.id,
  });

  await Attendance.deleteMany({
    studentId: req.params.id,
  });

  res.send("Student deleted");
});

// Fees
app.get("/fees", async (req, res) => {
  const fees = await Fee.find();
  res.json(fees);
});

app.post("/fees", async (req, res) => {
  const fee = new Fee({
    studentId: req.body.studentId,
    amount: Number(req.body.amount),
    mode: req.body.mode || "Cash",
  });

  await fee.save();

  res.json(fee);
});

app.delete("/fees/:id", async (req, res) => {
  await Fee.findByIdAndDelete(req.params.id);

  res.send("Fee deleted");
});

// Attendance
app.get("/attendance", async (req, res) => {
  const attendance = await Attendance.find();

  res.json(attendance);
});

app.post("/attendance", async (req, res) => {
  const attendance = new Attendance({
    studentId: req.body.studentId,
    status: req.body.status,
  });

  await attendance.save();

  res.json(attendance);
});

app.delete("/attendance/:id", async (req, res) => {
  await Attendance.findByIdAndDelete(req.params.id);

  res.send("Attendance deleted");
});

// Clear
app.get("/clear-students", async (req, res) => {
  await Student.deleteMany({});
  await Fee.deleteMany({});
  await Attendance.deleteMany({});

  res.send("All students, fees and attendance deleted");
});

app.listen(5000, () => {
  console.log("Server started on 5000");
});