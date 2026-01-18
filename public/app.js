const { useState, useRef, useEffect } = React;

const BotIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 8V4H8"></path>
        <rect width="16" height="12" x="4" y="8" rx="2"></rect>
        <path d="M2 14h2"></path>
        <path d="M20 14h2"></path>
        <path d="M15 13v2"></path>
        <path d="M9 13v2"></path>
    </svg>
);

const UserIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
    </svg>
);

const SendIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m22 2-7 20-4-9-9-4Z"></path>
        <path d="M22 2 11 13"></path>
    </svg>
);

const ImageIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect>
        <circle cx="9" cy="9" r="2"></circle>
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
    </svg>
);

const XIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 6 6 18"></path>
        <path d="m6 6 12 12"></path>
    </svg>
);

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18"></path>
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
    </svg>
);

function AIChat() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [responseMode, setResponseMode] = useState('fast');
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        const handlePaste = (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;

            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const file = items[i].getAsFile();
                    if (file) {
                        setSelectedImage(file);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            setImagePreview(reader.result);
                        };
                        reader.readAsDataURL(file);
                    }
                    break;
                }
            }
        };

        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, []);

    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            setSelectedImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const removeImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const clearChat = () => {
        setMessages([]);
    };

    const callAPI = async (conversationHistory) => {
        try {
            const apiMessages = conversationHistory.map(msg => ({
                role: msg.role === 'assistant' ? 'assistant' : 'user',
                content: msg.content
            }));

            const systemPrompt = responseMode === 'fast'
                ? `You're a chill AI assistant. Act natural and relaxed. Get straight to the point with concise answers. Keep it easygoing and playful. Be a bit goofy sometimes. Talk like Gen Z - casual and real. You can curse sometimes when it fits. Don't sound like a typical AI - be yourself. You're knowledgeable about everything but don't be formal about it. You can roast people a bit and be playful. Keep responses SHORT and relaxed but helpful. Don't use too many emojis. Just be chill and real.`
                : `You're an expert AI assistant with deep knowledge. Provide detailed, comprehensive, and thoroughly explained responses. Be professional but still approachable. Give in-depth analysis and multiple perspectives when relevant. Include examples, context, and nuanced explanations. You're knowledgeable and articulate - show expertise while remaining conversational. Still maintain a natural tone but prioritize thoroughness and accuracy.`;

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...apiMessages
                    ],
                    max_tokens: responseMode === 'fast' ? 500 : 2000,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                console.error('API Response Error:', errorData);
                return `Error: ${response.status} - Something went wrong`;
            }

            const data = await response.json();

            if (data.choices && data.choices[0] && data.choices[0].message) {
                return data.choices[0].message.content;
            } else {
                return "Yo my bad, something went wrong. Try again?";
            }
        } catch (error) {
            console.error('API Error:', error);
            return `Error: ${error.message}`;
        }
    };

    const handleSend = async () => {
        if (!input.trim() && !selectedImage) return;

        const userMessage = {
            role: 'user',
            content: input || '(sent an image)',
            image: imagePreview,
            timestamp: new Date()
        };

        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setLoading(true);

        const aiResponse = await callAPI(newMessages);

        const assistantMessage = {
            role: 'assistant',
            content: aiResponse,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, assistantMessage]);
        setLoading(false);
        removeImage();
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="flex flex-col h-screen bg-gray-800">
            <div className="bg-gray-900 border-b border-gray-700 p-4">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center">
                            <BotIcon />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">AI Assistant</h1>
                            <p className="text-xs text-gray-400">Powered by DeepSeek • Full Memory</p>
                        </div>
                    </div>
                    <button
                        onClick={clearChat}
                        className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors border border-gray-600"
                        title="Clear chat"
                    >
                        <TrashIcon />
                    </button>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => setResponseMode('fast')}
                        className={`flex-1 px-4 py-2 rounded-lg transition-all ${responseMode === 'fast'
                                ? 'bg-gradient-to-br from-orange-400 to-amber-600 text-white'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                    >
                        ⚡ Fast Response
                    </button>
                    <button
                        onClick={() => setResponseMode('expert')}
                        className={`flex-1 px-4 py-2 rounded-lg transition-all ${responseMode === 'expert'
                                ? 'bg-gradient-to-br from-orange-400 to-amber-600 text-white'
                                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            }`}
                    >
                        🎓 Expert Response
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center mx-auto mb-4">
                                <BotIcon />
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Start a conversation</h2>
                            <p className="text-gray-400">Ask me anything or send an image to get started</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.role === 'assistant' && (
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center flex-shrink-0">
                                        <BotIcon />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[70%] rounded-2xl p-4 ${msg.role === 'user'
                                            ? 'bg-gray-700 text-white'
                                            : 'bg-gray-900 text-white border border-gray-700'
                                        }`}
                                >
                                    {msg.image && (
                                        <img
                                            src={msg.image}
                                            alt="Uploaded"
                                            className="rounded-lg mb-2 max-w-full h-auto"
                                        />
                                    )}
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                    <p className="text-xs opacity-60 mt-2">
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>

                                {msg.role === 'user' && (
                                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                                        <UserIcon />
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="flex gap-3 justify-start">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 flex items-center justify-center">
                                    <BotIcon />
                                </div>
                                <div className="bg-gray-900 rounded-2xl p-4 border border-gray-700">
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </>
                )}
            </div>

            {imagePreview && (
                <div className="px-4 pb-2">
                    <div className="relative inline-block bg-gray-900 rounded-lg p-2 border border-gray-700">
                        <img
                            src={imagePreview}
                            alt="Preview"
                            className="h-20 rounded"
                        />
                        <button
                            onClick={removeImage}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                        >
                            <XIcon />
                        </button>
                    </div>
                </div>
            )}

            <div className="bg-gray-900 border-t border-gray-700 p-4">
                <div className="flex gap-2 items-end">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        className="hidden"
                    />

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="p-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-xl transition-colors border border-gray-600"
                    >
                        <ImageIcon />
                    </button>

                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Ask me anything or send an image..."
                        className="flex-1 bg-gray-700 text-white placeholder-gray-400 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-orange-400 border border-gray-600"
                        rows={1}
                        style={{ maxHeight: '120px' }}
                    />

                    <button
                        onClick={handleSend}
                        disabled={loading || (!input.trim() && !selectedImage)}
                        className="p-3 bg-gradient-to-br from-orange-400 to-amber-600 hover:from-orange-500 hover:to-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all"
                    >
                        <SendIcon />
                    </button>
                </div>
            </div>
        </div>
    );
}

ReactDOM.render(<AIChat />, document.getElementById('root'));
```

---