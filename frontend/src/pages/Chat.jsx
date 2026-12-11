import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import {
    MessageSquare,
    Sparkles,
    Send,
    Plus,
    Trash2,
    Bot,
    User,
} from "lucide-react";



import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

//   BACKEND


const sendMessageToBackend = async (userMessage, history, chatId) => {
    const response = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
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
    const [message, setMessage] = useState("");

    const [messages, setMessages] = useState([]);

    const [isLoading, setIsLoading] = useState(false);

    const [chatId, setChatId] = useState(null);

    const [chats, setChats] = useState([]);

    const hasProcessedPrompt = useRef(false);

    const fetchChats = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/chats");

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
                `http://localhost:5000/api/chats/${selectedChatId}`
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
                `http://localhost:5000/api/chats/${selectedChatId}`,
                {
                    method: "DELETE",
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
            const response = await fetch("http://localhost:5000/api/chats", {
                method: "POST",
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
                    "http://localhost:5000/api/chats",
                    {
                        method: "POST",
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



    return (
        <div className="app-container">
            <Sidebar
                chats={chats}
                onSelectChat={handleSelectChat}
                activeChatId={chatId}
            />
            <main className="main-content chat-main">
                <Topbar />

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
                            <button onClick={handleNewChat} className="new-chat-btn">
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

                                {messages.map((item) => (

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
