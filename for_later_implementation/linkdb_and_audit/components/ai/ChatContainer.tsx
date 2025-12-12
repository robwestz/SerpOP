/**
 * Chat Container Component
 * 
 * A complete chat interface with messages display and input area.
 * Handles message history, scrolling, and sending new messages.
 * 
 * @component
 * @example
 * ```tsx
 * const [messages, setMessages] = useState([
 *   { id: 1, type: 'ai', content: 'Hello! How can I help you today?' }
 * ]);
 * 
 * const handleSend = (message) => {
 *   setMessages([...messages, { 
 *     id: Date.now(), 
 *     type: 'user', 
 *     content: message 
 *   }]);
 * };
 * 
 * <ChatContainer 
 *   messages={messages}
 *   onSendMessage={handleSend}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md AI Chat Component specification
 */

import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import ChatMessage from './ChatMessage';
import Button from '../common/Button';
import Input from '../common/Input';

interface Message {
  /** Unique message ID */
  id: string | number;
  
  /** Message type */
  type: 'user' | 'ai';
  
  /** Message content */
  content: string;
  
  /** Optional timestamp */
  timestamp?: Date;
  
  /** Optional sender name */
  senderName?: string;
}

interface ChatContainerProps {
  /** Array of messages to display */
  messages: Message[];
  
  /** Handler called when user sends a message */
  onSendMessage: (message: string) => void;
  
  /** Whether the AI is currently typing/processing */
  isLoading?: boolean;
  
  /** Placeholder text for input */
  placeholder?: string;
  
  /** Additional CSS classes */
  className?: string;
}

export default function ChatContainer({ 
  messages,
  onSendMessage,
  isLoading = false,
  placeholder = "Type your message...",
  className = ""
}: ChatContainerProps) {
  
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  /**
   * Container:
   * - Background: white (light) / gray-800 (dark)
   * - Border-radius: 8px
   * - Padding: 24px
   * - Min-height: 600px
   * - Display: flex
   * - Flex-direction: column
   */
  const containerStyles = `
    bg-white dark:bg-gray-800
    rounded-lg
    p-6
    min-h-[600px]
    flex flex-col
  `;
  
  /**
   * Messages Container:
   * - Flex: 1
   * - Overflow-y: auto
   * - Padding: 16px
   * - Gap: 16px
   */
  const messagesContainerStyles = `
    flex-1
    overflow-y-auto
    p-4
    space-y-4
  `;
  
  /**
   * Input Area:
   * - Border-top: 1px solid gray-200 (light) / gray-700 (dark)
   * - Padding-top: 16px
   * - Display: flex
   * - Gap: 8px
   */
  const inputAreaStyles = `
    border-t border-gray-200 dark:border-gray-700
    pt-4
    flex gap-2
  `;
  
  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (inputValue.trim() && !isLoading) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };
  
  return (
    <div className={`${containerStyles} ${className}`.trim().replace(/\s+/g, ' ')}>
      {/* Messages Container */}
      <div className={messagesContainerStyles}>
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <p>No messages yet. Start a conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                type={message.type}
                content={message.content}
                timestamp={message.timestamp}
                senderName={message.senderName}
              />
            ))}
            
            {/* Loading indicator */}
            {isLoading && (
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 self-start">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
                <span className="text-sm">AI is typing...</span>
              </div>
            )}
            
            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
      
      {/* Input Area */}
      <form onSubmit={handleSubmit} className={inputAreaStyles}>
        {/* Input Field - Flex: 1 */}
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          disabled={isLoading}
          className="flex-1"
        />
        
        {/* Send Button */}
        <Button
          type="submit"
          variant="primary"
          disabled={!inputValue.trim() || isLoading}
          className="px-4"
        >
          <Send className="w-5 h-5" />
        </Button>
      </form>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Container:
 * - Background: white (light) / gray-800 (dark) ✓
 * - Border-radius: 8px ✓
 * - Padding: 24px ✓
 * - Min-height: 600px ✓
 * - Display: flex ✓
 * - Flex-direction: column ✓
 * 
 * Messages Container:
 * - Flex: 1 ✓
 * - Overflow-y: auto ✓
 * - Padding: 16px ✓
 * - Gap: 16px ✓
 * 
 * Input Area:
 * - Border-top: 1px solid gray-200 (light) / gray-700 (dark) ✓
 * - Padding-top: 16px ✓
 * - Display: flex ✓
 * - Gap: 8px ✓
 * 
 * Input Field:
 * - Flex: 1 ✓
 * - (Use standard input styling) ✓
 * 
 * Send Button:
 * - (Use primary button styling) ✓
 * - Icon: Send arrow ✓
 * 
 * Additional Features:
 * - Auto-scroll to bottom ✓
 * - Loading indicator ✓
 * - Empty state ✓
 * - Enter to send (Shift+Enter for new line) ✓
 * - Disabled state when loading ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Complete Chat Implementation:
 * ```tsx
 * function AIChat() {
 *   const [messages, setMessages] = useState([
 *     { 
 *       id: 1, 
 *       type: 'ai', 
 *       content: 'Hello! I'm your LinkDB AI assistant. How can I help you today?',
 *       timestamp: new Date()
 *     }
 *   ]);
 *   const [isLoading, setIsLoading] = useState(false);
 *   
 *   const handleSendMessage = async (content: string) => {
 *     // Add user message
 *     const userMessage = {
 *       id: Date.now(),
 *       type: 'user' as const,
 *       content,
 *       timestamp: new Date()
 *     };
 *     
 *     setMessages(prev => [...prev, userMessage]);
 *     setIsLoading(true);
 *     
 *     try {
 *       // Simulate AI response
 *       const response = await fetchAIResponse(content);
 *       
 *       const aiMessage = {
 *         id: Date.now() + 1,
 *         type: 'ai' as const,
 *         content: response,
 *         timestamp: new Date()
 *       };
 *       
 *       setMessages(prev => [...prev, aiMessage]);
 *     } catch (error) {
 *       console.error('Error:', error);
 *     } finally {
 *       setIsLoading(false);
 *     }
 *   };
 *   
 *   return (
 *     <ChatContainer 
 *       messages={messages}
 *       onSendMessage={handleSendMessage}
 *       isLoading={isLoading}
 *     />
 *   );
 * }
 * ```
 * 
 * 2. Chat in Card:
 * ```tsx
 * <Card title="AI Assistant">
 *   <ChatContainer 
 *     messages={messages}
 *     onSendMessage={handleSend}
 *     placeholder="Ask me anything about your links..."
 *   />
 * </Card>
 * ```
 * 
 * 3. With Message Persistence:
 * ```tsx
 * function PersistentChat() {
 *   const [messages, setMessages] = useState(() => {
 *     const saved = localStorage.getItem('chatHistory');
 *     return saved ? JSON.parse(saved) : [];
 *   });
 *   
 *   useEffect(() => {
 *     localStorage.setItem('chatHistory', JSON.stringify(messages));
 *   }, [messages]);
 *   
 *   return (
 *     <ChatContainer 
 *       messages={messages}
 *       onSendMessage={handleSend}
 *     />
 *   );
 * }
 * ```
 * 
 * 4. With Suggested Prompts:
 * ```tsx
 * function ChatWithSuggestions() {
 *   const suggestions = [
 *     "What's my link health score?",
 *     "Show top performing links",
 *     "Analyze competitor backlinks"
 *   ];
 *   
 *   return (
 *     <div>
 *       {messages.length === 1 && (
 *         <div className="mb-4">
 *           <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
 *             Suggested questions:
 *           </p>
 *           <div className="flex gap-2 flex-wrap">
 *             {suggestions.map((suggestion, i) => (
 *               <Button
 *                 key={i}
 *                 variant="secondary"
 *                 onClick={() => handleSendMessage(suggestion)}
 *               >
 *                 {suggestion}
 *               </Button>
 *             ))}
 *           </div>
 *         </div>
 *       )}
 *       
 *       <ChatContainer 
 *         messages={messages}
 *         onSendMessage={handleSendMessage}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
