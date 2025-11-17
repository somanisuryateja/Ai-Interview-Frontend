import React from 'react';

const ActiveInterviewLayout = ({
  user,
  mediaError,
  onDismissMediaError,
  isScreenSharing,
  screenStreamRef,
  userVideoRef,
  isVideoEnabled,
  isAudioEnabled,
  localStreamRef,
  isSpeaking,
  audioLevel,
  isAISpeaking,
  isStreaming,
  toggleAudio,
  toggleVideo,
  toggleScreenShare,
  browserSupportsSpeechRecognition,
  isVoiceListening,
  chatOpen,
  toggleChat,
  chatMessages,
  chatEndRef,
  newMessage,
  onNewMessageChange,
  handleKeyPress,
  sendMessage,
  leaveInterview
}) => (
  <div className="flex-1 flex overflow-hidden">
    <div className={`flex-1 flex flex-col ${chatOpen ? '' : 'w-full'}`}>
      <div className="flex-1 flex items-center justify-center bg-black p-4">
        <>
          {mediaError && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg max-w-md">
              <p className="text-sm">{mediaError}</p>
              <button
                onClick={onDismissMediaError}
                className="absolute top-1 right-1 text-white hover:text-gray-200"
              >
                ✕
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full max-w-6xl">
            <div className="relative bg-gray-800 rounded-lg overflow-hidden aspect-video">
              {isScreenSharing && screenStreamRef.current ? (
                <video
                  ref={userVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : isVideoEnabled ? (
                <video
                  ref={userVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover bg-black"
                />
              ) : null}

              {!isVideoEnabled && !isScreenSharing && (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-gray-900">
                  <div className="text-center">
                    <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <span className="text-4xl">📷</span>
                    </div>
                    <p className="text-gray-400">Camera Off</p>
                  </div>
                </div>
              )}

              {isVideoEnabled && !localStreamRef.current && !isScreenSharing && (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-gray-900">
                  <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading camera...</p>
                  </div>
                </div>
              )}

              <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 px-3 py-1 rounded-lg flex items-center space-x-2">
                <span className="text-white text-sm">
                  {isScreenSharing ? '📺 Screen Share' : (user?.name || 'You')}
                </span>

                {isAudioEnabled ? (
                  <div className="flex items-center space-x-1">
                    {isSpeaking ? (
                      <div className="flex items-center space-x-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <div className="w-1 h-1 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-1 h-1 bg-green-300 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    ) : (
                      <span className="text-green-400 text-xs">🎤</span>
                    )}
                  </div>
                ) : (
                  <span className="text-red-400 text-xs">🔇</span>
                )}
              </div>

              {isAudioEnabled && audioLevel > 0 && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 opacity-50">
                  <div
                    className="h-full bg-blue-400 transition-all duration-100"
                    style={{ width: `${audioLevel * 100}%` }}
                  ></div>
                </div>
              )}
            </div>

            <div className="relative bg-gray-800 rounded-lg overflow-hidden aspect-video">
              <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-blue-900 to-purple-900">
                <div className="text-center">
                  <div className="w-32 h-32 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                    <span className="text-5xl">🤖</span>
                  </div>
                  <p className="text-white text-xl font-semibold">AI Interviewer</p>
                  <p className="text-blue-200 text-sm mt-2">
                    {isAISpeaking ? 'Speaking...' : (isStreaming ? 'Thinking...' : 'Listening...')}
                  </p>
                </div>
              </div>
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 px-3 py-1 rounded-lg">
                <span className="text-white text-sm">AI Interviewer</span>
                <span className="ml-2 text-green-400">●</span>
              </div>
            </div>
          </div>
        </>
      </div>

      <div className="bg-gray-800 px-6 py-4 flex items-center justify-center space-x-4">
        <button
          onClick={toggleAudio}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            isAudioEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
          title={isAudioEnabled ? 'Mute' : 'Unmute'}
        >
          {isAudioEnabled ? '🎤' : '🔇'}
        </button>

        <button
          onClick={toggleVideo}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            isVideoEnabled
              ? 'bg-gray-700 hover:bg-gray-600 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
          title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
        >
          {isVideoEnabled ? '📹' : '📷'}
        </button>

        <button
          onClick={toggleScreenShare}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            isScreenSharing
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
          title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
        >
          🖥️
        </button>

        <div
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            !browserSupportsSpeechRecognition
              ? 'bg-amber-600 text-white'
              : isVoiceListening
              ? 'bg-green-600 text-white animate-pulse'
              : 'bg-gray-700 text-gray-200'
          }`}
          title={
            !browserSupportsSpeechRecognition
              ? 'This browser does not support speech recognition'
              : 'Auto voice capture listens automatically when you speak'
          }
        >
          {!browserSupportsSpeechRecognition
            ? 'Voice input not supported'
            : isVoiceListening
            ? 'Listening... speak naturally'
            : 'Auto voice ready — just start talking'}
        </div>

        <button
          onClick={toggleChat}
          className={`relative w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            chatOpen
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
          title={chatOpen ? 'Hide chat' : 'Show chat'}
        >
          💬
          {chatMessages.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {chatMessages.length}
            </span>
          )}
        </button>

        <button
          onClick={leaveInterview}
          className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-colors"
          title="Leave interview"
        >
          📞
        </button>
      </div>
    </div>

    {chatOpen && (
      <div className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col">
        <div className="px-4 py-3 border-b border-gray-700">
          <h3 className="text-white font-semibold">Chat</h3>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {chatMessages.length === 0 ? (
            <div className="text-center text-gray-400 mt-8">
              <p>No messages yet</p>
              <p className="text-sm mt-2">Start the interview to begin chatting</p>
            </div>
          ) : (
            chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white'
                      : msg.sender === 'ai'
                      ? 'bg-gray-700 text-white'
                      : 'bg-yellow-600 text-white'
                  }`}
                >
                  <div className="text-xs font-semibold mb-1 opacity-80">
                    {msg.senderName}
                  </div>
                  <div className="text-sm whitespace-pre-wrap">
                    {msg.message}
                    {msg.isStreaming && (
                      <span className="inline-block w-2 h-4 bg-current ml-1 animate-pulse"></span>
                    )}
                  </div>
                  <div className="text-xs opacity-60 mt-1">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="border-t border-gray-700 p-4">
          <div className="flex space-x-2">
            <textarea
              value={newMessage}
              onChange={(e) => onNewMessageChange(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              rows={2}
              className="flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);

export default ActiveInterviewLayout;

