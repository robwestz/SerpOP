/**
 * Chat Message Component
 * 
 * Displays a chat message from either user or AI assistant.
 * 
 * @component
 * @example
 * ```tsx
 * <ChatMessage
 *   type="user"
 *   content="How can I improve my link profile?"
 * />
 * 
 * <ChatMessage
 *   type="ai"
 *   content="I recommend focusing on anchor text diversity..."
 * />
 * ```
 */

import { Bot, User } from 'lucide-react';

interface ChatMessageProps {
  /** Message type - determines styling and icon */
  type: 'user' | 'ai';
  
  /** Message content */
  content: string;
  
  /** Optional timestamp */
  timestamp?: string;
  
  /** Optional CSS classes */
  className?: string;
}

export default function ChatMessage({
  type,
  content,
  timestamp,
  className = '',
}: ChatMessageProps) {
  const isUser = type === 'user';

  return (
    <div
      className={`flex items-start gap-3 ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      } ${className}`.trim()}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-gradient-to-br from-purple-600 to-blue-600 text-white'
        }`}
      >
        {isUser ? (
          <User className="w-5 h-5" />
        ) : (
          <Bot className="w-5 h-5" />
        )}
      </div>

      {/* Message Bubble */}
      <div
        className={`flex-1 max-w-[80%] ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        {/* Message Content */}
        <div
          className={`px-4 py-3 rounded-2xl ${
            isUser
              ? 'bg-blue-600 text-white rounded-tr-none'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-tl-none'
          }`}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {content}
          </p>
        </div>

        {/* Timestamp */}
        {timestamp && (
          <p
            className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${
              isUser ? 'text-right' : 'text-left'
            }`}
          >
            {timestamp}
          </p>
        )}
      </div>
    </div>
  );
}
