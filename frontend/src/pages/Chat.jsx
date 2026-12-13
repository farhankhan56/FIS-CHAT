import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Mic, MicOff } from "lucide-react";
import { API_URL } from "../config";

import {
    Menu,
    MessageSquare,
    Sparkles,
    Send,
    Plus,
    Trash2,
    Bot,
    User,
    Copy,
    Share2,
    Volume2,
    VolumeX,
    RefreshCw,
    Pencil,
} from "lucide-react";



import Sidebar from "../components/Sidebar";

//   BACKEND


const sendMessageToBackend = async (userMessage, history, chatId) => {
    const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            message: userMessage,
            history: history,
            chatId: chatId,
        }),
    });

    if (!response.ok) {
        throw new Error("Backend request failed");
    }

    const data = await response.json();
    return data.reply;
};


// END BACKEND

function Chat() {
    const location = useLocation();

    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [chatId, setChatId] = useState(null);
    const [chats, setChats] = useState([]);
    const [isListening, setIsListening] = useState(false);
    const [voiceLanguage, setVoiceLanguage] = useState("hi-IN");
    const recognitionRef = useRef(null);
    const hasProcessedPrompt = useRef(false);
    const shouldContinueListeningRef = useRef(false);
    const [speaking, setSpeaking] = useState(false);
    const [editingIndex, setEditingIndex] = useState(null);
    const [editedText, setEditedText] = useState("");

    const fetchChats = async () => {
        try {

            const response = await fetch(`${API_URL}/api/chats`, {
                credentials: "include",
            });

            if (!response.ok) {
                throw new Error("Failed to fetch chats");
            }

            const data = await response.json();

            setChats(data.chats);

        } catch (error) {
            console.error("Chat History Error:", error);
        }
    };


    const handleSelectChat = async (selectedChatId) => {
        try {
            const response = await fetch(
                `${API_URL}/api/chats/${selectedChatId}`,
                {
                    credentials: "include",
                }
            );
            if (!response.ok) {
                throw new Error("Failed to load selected chat");
            }

            const data = await response.json();

            setChatId(data.chat._id);

            const formattedMessages = data.chat.messages.map(
                (item, index) => ({
                    id: index + 1,
                    text: item.content,
                    sender: item.role,
                })
            );

            setMessages(formattedMessages);
            setMessage("");

        } catch (error) {
            console.error("Load Chat Error:", error);
            alert("Unable to load this conversation.");
        }
    };


    useEffect(() => {
        fetchChats();
    }, []);


    const handleDeleteChat = async (selectedChatId) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this chat?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `${API_URL}/api/chats/${selectedChatId}`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete chat.");
            }

            // Refresh recent chats
            await fetchChats();

            // If currently open chat was deleted
            if (chatId === selectedChatId) {
                setChatId(null);
                setMessages([]);
                setMessage("");
            }

        } catch (error) {
            console.error("Delete Chat Error:", error);
            alert("Unable to delete chat. Please try again.");
        }
    };



    const handleSend = async () => {
        if (!message.trim() || isLoading) return;

        // Check current chat ID
        if (!chatId) {
            alert("Please click New Chat before sending a message.");
            return;
        }

        const userMessage = message.trim();

        const updatedHistory = [
            ...messages,
            {
                id: Date.now(),
                text: userMessage,
                sender: "user",
            },
        ];

        setMessages((previous) => [
            ...previous,
            {
                id: Date.now(),
                text: userMessage,
                sender: "user",
            },
        ]);

        setMessage("");
        setIsLoading(true);

        try {
            const reply = await sendMessageToBackend(
                userMessage,
                updatedHistory,
                chatId
            );

            setMessages((previous) => [
                ...previous,
                {
                    id: Date.now() + 1,
                    text: reply,
                    sender: "assistant",
                },
            ]);

            await fetchChats();

        } catch (error) {
            setMessages((previous) => [
                ...previous,
                {
                    id: Date.now() + 1,
                    text: "Sorry, backend connection failed. Please try again.",
                    sender: "assistant",
                },
            ]);

            console.error("Chat API Error:", error);

        } finally {
            setIsLoading(false);
        }
    };



    const handleNewChat = async () => {
        try {
            const response = await fetch(`${API_URL}/api/chats`, {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
            });

            if (!response.ok) {
                throw new Error("Failed to create new chat");
            }

            const data = await response.json();

            setChatId(data.chat._id);
            setMessages([]);
            setMessage("");

            await fetchChats();

        } catch (error) {
            console.error("New Chat Error:", error);
            alert("Unable to create a new chat. Please try again.");
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const clearChat = () => {
        setMessages([]);
    };


    useEffect(() => {
        const dashboardPrompt = location.state?.prompt;

        if (!dashboardPrompt || hasProcessedPrompt.current) return;

        hasProcessedPrompt.current = true;

        const startDashboardChat = async () => {
            try {
                // Create a new chat
                const response = await fetch(
                    `${API_URL}/api/chats`,
                    {
                        method: "POST",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json",
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to create new chat");
                }

                const data = await response.json();
                const newChatId = data.chat._id;

                setChatId(newChatId);

                const userMessage = dashboardPrompt.trim();

                setMessage("");
                setMessages([
                    {
                        id: Date.now(),
                        text: userMessage,
                        sender: "user",
                    },
                ]);

                setIsLoading(true);

                // Send prompt to AI
                const reply = await sendMessageToBackend(
                    userMessage,
                    [
                        {
                            id: Date.now(),
                            text: userMessage,
                            sender: "user",
                        },
                    ],
                    newChatId
                );

                setMessages((previous) => [
                    ...previous,
                    {
                        id: Date.now() + 1,
                        text: reply,
                        sender: "assistant",
                    },
                ]);

                await fetchChats();

            } catch (error) {
                console.error("Dashboard Chat Error:", error);

                setMessages((previous) => [
                    ...previous,
                    {
                        id: Date.now() + 1,
                        text: "Sorry, something went wrong. Please try again.",
                        sender: "assistant",
                    },
                ]);

            } finally {
                setIsLoading(false);
            }
        };

        startDashboardChat();

    }, [location.state]);



    const handleVoiceInput = () => {
        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Voice recognition is not supported. Please use Google Chrome.");
            return;
        }

        if (isListening) {
            shouldContinueListeningRef.current = false;
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const recognition = new SpeechRecognition();

        recognitionRef.current = recognition;
        shouldContinueListeningRef.current = true;

        recognition.lang = voiceLanguage;
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event) => {
            let transcript = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }

            setMessage(transcript);
        };

        recognition.onerror = (event) => {
            console.error("Voice Error:", event.error);

            if (
                event.error === "not-allowed" ||
                event.error === "service-not-allowed"
            ) {
                shouldContinueListeningRef.current = false;
                setIsListening(false);
            }
        };

        recognition.onend = () => {
            if (shouldContinueListeningRef.current) {
                try {
                    recognition.start();
                } catch (error) {
                    console.log("Voice restart:", error.message);
                }
            } else {
                setIsListening(false);
            }
        };

        recognition.start();
    };

    // Copy Full AI Response
    const handleCopyResponse = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            alert("Response copied successfully!");
        } catch (error) {
            console.error("Copy Error:", error);
        }
    };

    // Share AI Response
    const handleShareResponse = async (text) => {
        try {
            if (navigator.share) {
                await navigator.share({
                    title: "FIS CHAT Response",
                    text: text,
                });
            } else {
                await navigator.clipboard.writeText(text);
                alert("Sharing is not supported. Text copied instead!");
            }
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error("Share Error:", error);
            }
        }
    };

    // Read Aloud / Stop
    // Read Aloud with Automatic Language Detection
    const handleReadAloud = (text) => {
        if (!("speechSynthesis" in window)) {
            alert("Text to speech is not supported in this browser.");
            return;
        }

        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }

        window.speechSynthesis.cancel();

        // Detect Hindi or English
        const isHindi = /[\u0900-\u097F]/.test(text);

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = isHindi ? "hi-IN" : "en-IN";
        utterance.rate = 1;
        utterance.pitch = 1;

        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => setSpeaking(false);
        utterance.onerror = () => setSpeaking(false);

        window.speechSynthesis.speak(utterance);
    };


    const handleRegenerate = async (assistantIndex) => {
        if (isLoading || !chatId) return;

        // Find the previous user message
        const userMessage = messages
            .slice(0, assistantIndex)
            .reverse()
            .find((item) => item.sender === "user");

        if (!userMessage) return;

        setIsLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/chat/${chatId}/regenerate`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Regeneration failed.");
            }

            // Replace the old AI response
            setMessages((previous) => {
                const updated = [...previous];
                updated[assistantIndex] = {
                    ...updated[assistantIndex],
                    text: data.reply,
                };
                return updated;
            });

            await fetchChats();

        } catch (error) {
            console.error("Regenerate Error:", error);
            alert("Unable to regenerate response. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };


    const handleStartEdit = (index, text) => {
        setEditingIndex(index);
        setEditedText(text);
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setEditedText("");
    };

    const handleSaveEdit = async (index) => {
        if (!editedText.trim() || isLoading || !chatId) return;

        setIsLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/chat/${chatId}/edit`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messageIndex: index,
                        newMessage: editedText.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Edit failed");
            }

            setMessages((previous) => [
                ...previous.slice(0, index),
                {
                    ...previous[index],
                    text: editedText.trim(),
                },
                {
                    id: Date.now() + 1,
                    text: data.reply,
                    sender: "assistant",
                },
            ]);

            setEditingIndex(null);
            setEditedText("");

            await fetchChats();

        } catch (error) {
            console.error("Edit Message Error:", error);
            alert("Unable to edit message. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };



    return (
        <div className="app-container">
            {isMobileOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}

            <Sidebar
                chats={chats}
                onSelectChat={handleSelectChat}
                onDeleteChat={handleDeleteChat}
                activeChatId={chatId}
                isMobileOpen={isMobileOpen}
                onClose={() => setIsMobileOpen(false)}
            />
            <main className="main-content chat-main">
                <button
                    className="mobile-menu-btn"
                    onClick={() => setIsMobileOpen(true)}
                    aria-label="Open sidebar"
                >
                    <Menu size={23} />
                </button>

                    <div className="chat-page">
                    
                        <div className="chat-header">
                            <div>
                                <h2>
                                    <Sparkles size={21} />
                                    AI Assistant
                                </h2>

                                <p>Your intelligent workspace assistant</p>
                            </div>

                            <div className="chat-header-actions">

                                <button className="upgrade-btn">
                                    <Plus size={17} />
                                    Upgrade
                                </button>

                                <button
                                    onClick={handleNewChat}
                                    className="new-chat-btn"
                                >
                                    <Plus size={17} />
                                    New Chat
                                </button>

                                <button
                                    onClick={clearChat}
                                    className="clear-chat-btn"
                                    aria-label="Clear conversation"
                                >
                                    <Trash2 size={18} />
                                </button>

                            </div>
                        </div>


                        <div className="chat-messages">

                            {messages.length === 0 ? (

                                <div className="chat-welcome">

                                    <div className="chat-welcome-icon">
                                        <Sparkles size={32} />
                                    </div>

                                    <h1>How can I help you today?</h1>

                                    <p>
                                        Ask questions, learn new things, or explore your ideas
                                        with AI Hub.
                                    </p>

                                    <div className="suggestion-cards">

                                        <button
                                            onClick={() =>
                                                setMessage("Explain JavaScript in simple language")
                                            }
                                        >
                                            <MessageSquare size={20} />
                                            <strong>Learn something</strong>
                                            <span>Explain a technical concept</span>
                                        </button>

                                        <button
                                            onClick={() =>
                                                setMessage("Help me build a React project")
                                            }
                                        >
                                            <Bot size={20} />
                                            <strong>Build a project</strong>
                                            <span>Get development guidance</span>
                                        </button>

                                        <button
                                            onClick={() =>
                                                setMessage("Help me improve my resume")
                                            }
                                        >
                                            <User size={20} />
                                            <strong>Career guidance</strong>
                                            <span>Improve your professional skills</span>
                                        </button>

                                    </div>

                                </div>

                            ) : (

                                <div className="message-list">

                                    {messages.map((item, index) => (

                                        <div
                                            key={item.id}
                                            className={`message-row ${item.sender}`}
                                        >

                                            <div className="message-avatar">
                                                {item.sender === "user" ? (
                                                    <User size={18} />
                                                ) : (
                                                    <Sparkles size={18} />
                                                )}
                                            </div>

                                            <div className="message-content">
                                                <strong>
                                                    {item.sender === "user" ? "You" : "AI Hub"}
                                                </strong>

                                                {item.sender === "user" && editingIndex === index ? (
                                                    <div className="edit-message-box">
                                                        <textarea
                                                            value={editedText}
                                                            onChange={(e) => setEditedText(e.target.value)}
                                                            rows={3}
                                                            autoFocus
                                                        />

                                                        <div className="edit-message-buttons">
                                                            <button type="button" onClick={handleCancelEdit}>
                                                                Cancel
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleSaveEdit(index)}
                                                                disabled={!editedText.trim() || isLoading}
                                                            >
                                                                Save & Send
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (

                                                    <div className="markdown-content">

                                                        <ReactMarkdown
                                                            remarkPlugins={[remarkGfm]}
                                                            components={{
                                                                pre({ children }) {
                                                                    const codeElement = children;

                                                                    const codeText = String(
                                                                        codeElement?.props?.children ?? ""
                                                                    ).replace(/\n$/, "");

                                                                    const language =
                                                                        codeElement?.props?.className
                                                                            ?.replace("language-", "") || "Code";

                                                                    return (
                                                                        <div className="code-block-wrapper">
                                                                            <div className="code-block-header">
                                                                                <span>{language}</span>

                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        navigator.clipboard.writeText(codeText)
                                                                                    }
                                                                                >
                                                                                    Copy Code
                                                                                </button>
                                                                            </div>

                                                                            <pre>{children}</pre>
                                                                        </div>
                                                                    );
                                                                }
                                                            }}
                                                        >

                                                            {item.text}
                                                        </ReactMarkdown>
                                                    </div>
                                                )}



                                                <div className="message-actions">

                                                    {item.sender === "user" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStartEdit(index, item.text)}
                                                            disabled={isLoading}
                                                            title="Edit message"
                                                        >
                                                            <Pencil size={16} /> Edit
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyResponse(item.text)}
                                                        title="Copy full response"
                                                    >
                                                        <Copy size={16} />
                                                        Copy
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleShareResponse(item.text)}
                                                        title="Share response"
                                                    >
                                                        <Share2 size={16} />
                                                        Share
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleReadAloud(item.text)}
                                                        title={speaking ? "Stop reading" : "Read aloud"}
                                                    >
                                                        {speaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
                                                        {speaking ? "Stop" : "Read Aloud"}
                                                    </button>
                                                    {item.sender === "assistant" &&
                                                        index === messages.length - 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRegenerate(index)}
                                                                disabled={isLoading}
                                                                title="Regenerate response"
                                                            >
                                                                <RefreshCw size={16} />
                                                                Regenerate
                                                            </button>
                                                        )}
                                                </div>



                                            </div>

                                        </div>

                                    ))}

                                    {isLoading && (
                                        <div className="message-row assistant">
                                            <div className="message-avatar">
                                                <Sparkles size={18} />
                                            </div>

                                            <div className="message-content">
                                                <strong>AI Hub</strong>
                                                <p>AI Hub is thinking...</p>
                                            </div>
                                        </div>
                                    )}

                                </div>

                            )}

                        </div>

                        <div className="chat-input-area">

                            <div className="chat-input-box">

                                <textarea
                                    placeholder="Message AI Hub..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    rows={2}
                                />


                                <div className="chat-input-footer">

                                    <div className="voice-controls">

                                        <select
                                            value={voiceLanguage}
                                            onChange={(e) => setVoiceLanguage(e.target.value)}
                                            className="voice-language"
                                            disabled={isListening}
                                        >
                                            <option value="hi-IN">Hindi</option>
                                            <option value="en-IN">English</option>
                                        </select>

                                        <button
                                            type="button"
                                            className={`mic-btn ${isListening ? "listening" : ""}`}
                                            onClick={handleVoiceInput}
                                            title={isListening ? "Stop recording" : "Start voice input"}
                                        >
                                            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                                        </button>

                                    </div>

                                    <button
                                        onClick={handleSend}
                                        disabled={!message.trim() || isLoading}
                                        aria-label="Send message"
                                    >
                                        <Send size={18} />
                                    </button>

                                </div>


                            </div>

                        </div>

                    </div>

            </main>
        </div>
    );
}

export default Chat;
