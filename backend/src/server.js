
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const Chat = require("./models/Chat");
const connectDB = require("./config/db");
const app = express();

app.use(cors());
app.use(express.json());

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

app.post("/api/chat", async (req, res) => {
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

    // Find existing chat
    const chat = await Chat.findById(chatId);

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


// CHAT API ADD KARNE KI JAGAH


// Create New Chat
app.post("/api/chats", async (req, res) => {
  try {
    const newChat = await Chat.create({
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
app.get("/api/chats", async (req, res) => {
  try {
    const chats = await Chat.find()
      .sort({ updatedAt: -1 });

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
app.get("/api/chats/:id", async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);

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
app.delete("/api/chats/:id", async (req, res) => {
  try {
    const deletedChat = await Chat.findByIdAndDelete(req.params.id);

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