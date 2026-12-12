const express = require("express");
const cors = require("cors");
require("dotenv").config();

const Chat = require("./models/Chat");
const connectDB = require("./config/db");
const app = express();

const User = require("./models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");


app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://fis-chat.vercel.app"
    ],
    credentials: true
  })
);

app.use(express.json());
app.use(cookieParser());


// USER SIGNUP API
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check existing user
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered."
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Store token in HTTP-only cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Signup Error:", error);

    res.status(500).json({
      success: false,
      message: "Signup failed. Please try again."
    });
  }
});



// USER LOGIN API
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Set cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(200).json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
});



// USER LOGOUT API

// USER LOGOUT API
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
  });

  res.status(200).json({
    success: true,
    message: "Logout successful."
  });
});




// AUTHENTICATION MIDDLEWARE
const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login first."
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please login again."
      });
    }

    req.user = user;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please login again."
    });
  }
};


// GET LOGGED-IN USER API
app.get("/api/auth/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email
    }
  });
});



// Test API
app.get("/", (req, res) => {
  res.send("AI Hub Backend is running!");
});

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "Frontend connected to AI Hub Backend!"
  });
});

//  Gemini AI Chat API

app.post("/api/chat", protect, async (req, res) => {
  const { message, history, chatId } = req.body;

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid message."
    });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key is missing in .env");
    }


    // Find chat belonging to the logged-in user
    const chat = await Chat.findOne({
      _id: chatId,
      user: req.user._id
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found. Please create a new chat."
      });
    }

    // Import Gemini SDK
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const conversation = Array.isArray(history) && history.length > 0
      ? history
        .filter(item => item.text && item.text.trim())
        .map(item => ({
          role: item.sender === "assistant" ? "model" : "user",
          parts: [{ text: item.text }]
        }))
      : [
        {
          role: "user",
          parts: [{ text: message.trim() }]
        }
      ];


    let response;
    let lastError;

    // Maximum 3 attempts
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: conversation
        });

        break;

      } catch (error) {
        lastError = error;

        const is503 =
          error.status === 503 ||
          error.code === 503 ||
          error.status === "UNAVAILABLE" ||
          String(error.message).includes("503") ||
          String(error.message).includes("UNAVAILABLE");

        if (!is503 || attempt === 3) {
          throw error;
        }

        console.log(`Gemini busy. Retrying: ${attempt}/3`);

        await new Promise(resolve =>
          setTimeout(resolve, 1000 * attempt)
        );
      }
    }

    if (!response?.text) {
      throw lastError || new Error("Empty AI response");
    }


    // Save user and AI messages in MongoDB
    chat.messages.push(
      {
        role: "user",
        content: message.trim()
      },
      {
        role: "assistant",
        content: response.text
      }
    );

    // Set chat title from first user message
    if (chat.messages.length === 2) {
      chat.title = message.trim().slice(0, 40);
    }

    await chat.save();

    return res.json({
      success: true,
      reply: response.text,
      chatId: chat._id
    });

  } catch (error) {
    console.error("Gemini API Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process your message. Please try again."
    });
  }
});


// Regenerate Last AI Response
app.post("/api/chat/:chatId/regenerate", protect, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      user: req.user._id
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found."
      });
    }

    // Find the last user message
    const lastUserIndex = chat.messages
      .map(item => item.role)
      .lastIndexOf("user");

    if (lastUserIndex === -1) {
      return res.status(400).json({
        success: false,
        message: "No user message found."
      });
    }

    // Prepare conversation up to the last user message
    const conversation = chat.messages
      .slice(0, lastUserIndex + 1)
      .map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }]
      }));

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });



    let response;
    let lastError;

    // Maximum 3 attempts
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: conversation
        });

        break;

      } catch (error) {
        lastError = error;

        const is503 =
          error.status === 503 ||
          error.code === 503 ||
          error.status === "UNAVAILABLE" ||
          String(error.message).includes("503") ||
          String(error.message).includes("UNAVAILABLE");

        if (!is503 || attempt === 3) {
          throw error;
        }

        console.log(`Gemini busy. Retrying: ${attempt}/3`);

        await new Promise(resolve =>
          setTimeout(resolve, 1000 * attempt)
        );
      }
    }

    if (!response?.text) {
      throw lastError || new Error("Empty AI response");
    }

    // Remove old AI response and save new response
    chat.messages = chat.messages.slice(0, lastUserIndex + 1);

    chat.messages.push({
      role: "assistant",
      content: response.text
    });

    await chat.save();

    res.json({
      success: true,
      reply: response.text,
      chatId: chat._id
    });

  } catch (error) {
    console.error("Regenerate Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to regenerate response. Please try again."
    });
  }
});

// Edit User Message and Regenerate AI Response
app.post("/api/chat/:chatId/edit", protect, async (req, res) => {
  try {
    const { messageIndex, newMessage } = req.body;

    if (
      !Number.isInteger(messageIndex) ||
      typeof newMessage !== "string" ||
      !newMessage.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid edit request."
      });
    }

    const chat = await Chat.findOne({
      _id: req.params.chatId,
      user: req.user._id
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found."
      });
    }

    const targetMessage = chat.messages[messageIndex];

    if (!targetMessage || targetMessage.role !== "user") {
      return res.status(400).json({
        success: false,
        message: "Invalid user message."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key is missing.");
    }

    // Keep conversation before the edited message
    const previousMessages = chat.messages.slice(0, messageIndex);

    const conversation = [
      ...previousMessages.map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }]
      })),
      {
        role: "user",
        parts: [{ text: newMessage.trim() }]
      }
    ];

    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: conversation
    });

    if (!response?.text) {
      throw new Error("Empty AI response.");
    }

    // Replace edited message and remove old following messages
    chat.messages = [
      ...previousMessages,
      {
        role: "user",
        content: newMessage.trim()
      },
      {
        role: "assistant",
        content: response.text
      }
    ];

    await chat.save();

    res.json({
      success: true,
      reply: response.text,
      chatId: chat._id
    });

  } catch (error) {
    console.error("Edit Message Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to edit message. Please try again."
    });
  }
});



// CHAT API ADD KARNE KI JAGAH


// Create New Chat
app.post("/api/chats", protect, async (req, res) => {
  try {
    const newChat = await Chat.create({
      user: req.user._id,
      title: "New Chat",
      messages: [],
    });

    res.status(201).json({
      success: true,
      chat: newChat,
    });

  } catch (error) {
    console.error("Create Chat Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to create new chat.",
    });
  }
});


// Get All Chats
app.get("/api/chats", protect, async (req, res) => {
  try {
    const chats = await Chat.find({
      user: req.user._id
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      chats,
    });

  } catch (error) {
    console.error("Get Chats Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch chats.",
    });
  }
});


// Get Single Chat
app.get("/api/chats/:id", protect, async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found.",
      });
    }

    res.status(200).json({
      success: true,
      chat,
    });

  } catch (error) {
    console.error("Get Single Chat Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch chat.",
    });
  }
});


// Delete Chat
app.delete("/api/chats/:id", protect, async (req, res) => {
  try {
    const deletedChat = await Chat.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!deletedChat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Chat deleted successfully.",
    });

  } catch (error) {
    console.error("Delete Chat Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to delete chat.",
    });
  }
});


//  END CHAT API
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});