import React, { useState, useRef, useEffect } from 'react';
import { api } from '../utils/api';
import { Send, Bot, User, Loader2 } from 'lucide-react';

const ChatBot = () => {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Kamusta! I am your Store Assistant. You can ask me about your current stock, sales, or what needs restocking.' }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userText = inputMessage.trim();
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await api.sendChatMessage(userText);
      setMessages(prev => [...prev, { role: 'ai', text: response.reply }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: "I'm sorry, I couldn't process that right now. Please ensure the AI integration is properly configured." 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] sm:h-[calc(100vh-6rem)] flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-brand-600 px-4 py-3 flex items-center shadow-sm z-10">
        <div className="bg-white/20 p-2 rounded-full mr-3">
          <Bot className="text-white w-6 h-6" />
        </div>
        <div>
          <h2 className="text-white font-bold text-lg leading-tight">Store Assistant</h2>
          <p className="text-brand-100 text-xs font-medium">Powered by Gemini AI</p>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              {/* Avatar */}
              <div className={`flex-shrink-0 flex items-end justify-center w-8 h-8 rounded-full ${
                msg.role === 'user' ? 'ml-2 bg-blue-100 text-blue-600' : 'mr-2 bg-brand-100 text-brand-600'
              }`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>

              {/* Message Bubble */}
              <div className={`px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-none' 
                  : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="flex flex-row max-w-[85%]">
              <div className="flex-shrink-0 flex items-end justify-center w-8 h-8 rounded-full mr-2 bg-brand-100 text-brand-600">
                <Bot size={16} />
              </div>
              <div className="px-4 py-3 bg-white border border-gray-100 rounded-2xl rounded-bl-none shadow-sm flex items-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
                <span className="text-xs text-gray-500 font-medium">Thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-3 sm:p-4">
        <form onSubmit={handleSendMessage} className="flex space-x-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask about inventory, sales..."
            className="flex-1 bg-gray-50 border border-gray-200 text-gray-800 text-sm rounded-full px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !inputMessage.trim()}
            className={`p-2.5 rounded-full flex items-center justify-center transition-all ${
              inputMessage.trim() && !isLoading
                ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-md hover:shadow-lg'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send size={18} className={inputMessage.trim() && !isLoading ? 'translate-x-0.5' : ''} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatBot;
