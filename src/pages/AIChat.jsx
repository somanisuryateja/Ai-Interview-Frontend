import React, { useState } from 'react';
import { useSelector } from 'react-redux';

const AIChat = () => {
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const { token } = useSelector((state) => state.auth);

  const sendMessage = async () => {
    if (!message.trim()) return;

    setLoading(true);
    const userMessage = message;
    setMessage('');

    try {
      const res = await fetch('http://localhost:3000/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: userMessage,
          context: 'You are an AI assistant for a hiring platform. Help users with interview preparation, resume analysis, and career advice.'
        })
      });

      const data = await res.json();

      if (data.success) {
        const newChat = {
          user: userMessage,
          ai: data.response,
          timestamp: new Date().toLocaleTimeString()
        };
        setChatHistory(prev => [...prev, newChat]);
        setResponse(data.response);
      } else {
        setResponse('Sorry, I encountered an error. Please try again.');
      }
    } catch (error) {
      setResponse('Sorry, I encountered an error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          AI Assistant
        </h2>
        <p className="text-gray-600">
          Chat with our AI assistant for interview preparation, resume analysis, and career advice.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        {/* Chat History */}
        <div className="h-96 overflow-y-auto border rounded-lg p-4 mb-4 bg-gray-50">
          {chatHistory.length === 0 ? (
            <div className="text-center text-gray-500">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🤖</span>
              </div>
              <p>Start a conversation with our AI assistant!</p>
              <p className="text-sm mt-2">Try asking about interview tips, resume advice, or career guidance.</p>
            </div>
          ) : (
            chatHistory.map((chat, index) => (
              <div key={index} className="mb-4">
                <div className="flex justify-end mb-2">
                  <div className="bg-blue-600 text-white rounded-lg p-3 max-w-xs">
                    <p className="text-sm">{chat.user}</p>
                    <p className="text-xs text-blue-200 mt-1">{chat.timestamp}</p>
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="bg-white border rounded-lg p-3 max-w-xs">
                    <p className="text-sm text-gray-800">{chat.ai}</p>
                    <p className="text-xs text-gray-500 mt-1">{chat.timestamp}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input Area */}
        <div className="flex space-x-4">
          <div className="flex-1">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about interviews, resumes, or career advice..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={3}
              disabled={loading}
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={loading || !message.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Sending...
              </div>
            ) : (
              'Send'
            )}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="mt-4">
          <p className="text-sm text-gray-600 mb-2">Quick questions:</p>
          <div className="flex flex-wrap gap-2">
            {[
              "Give me interview tips for software developers",
              "How can I improve my resume?",
              "What are common interview questions?",
              "Tell me about career growth in tech"
            ].map((quickQuestion, index) => (
              <button
                key={index}
                onClick={() => setMessage(quickQuestion)}
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full transition-colors"
              >
                {quickQuestion}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
