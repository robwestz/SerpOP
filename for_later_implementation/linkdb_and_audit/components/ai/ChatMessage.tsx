/**
 * Chat Message Component
 * 
 * Displays a single message in a chat interface.
 * Supports user and AI message variants with different styling.
 * 
 * @component
 * @example
 * ```tsx
 * // User message
 * <ChatMessage 
 *   type="user"
 *   content="What is my link health score?"
 *   timestamp={new Date()}
 * />
 * 
 * // AI message
 * <ChatMessage 
 *   type="ai"
 *   content="Your current link health score is 85, which is excellent."
 *   timestamp={new Date()}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md AI Chat Component specification
 */

interface ChatMessageProps {
  /** Message type (user or AI) */
  type: 'user' | 'ai';
  
  /** Message content */
  content: string;
  
  /** Optional timestamp */
  timestamp?: Date;
  
  /** Optional sender name */
  senderName?: string;
  
  /** Additional CSS classes */
  className?: string;
}

export default function ChatMessage({ 
  type,
  content,
  timestamp,
  senderName,
  className = ""
}: ChatMessageProps) {
  
  /**
   * Message Bubble (User):
   * - Background: blue-600
   * - Color: white
   * - Border-radius: 8px (with 2px on bottom-right for tail effect)
   * - Padding: 12px 16px (py-3 px-4)
   * - Max-width: 70%
   * - Align-self: flex-end
   * - Font: 16px, Regular
   * 
   * Message Bubble (AI):
   * - Background: gray-100 (light) / gray-700 (dark)
   * - Color: gray-900 (light) / gray-100 (dark)
   * - Border-radius: 8px (with 2px on bottom-left for tail effect)
   * - Padding: 12px 16px (py-3 px-4)
   * - Max-width: 70%
   * - Align-self: flex-start
   * - Font: 16px, Regular
   */
  const bubbleStyles = type === 'user'
    ? `
        bg-blue-600
        text-white
        rounded-lg rounded-br-sm
        py-3 px-4
        max-w-[70%]
        self-end
        text-base
      `
    : `
        bg-gray-100 dark:bg-gray-700
        text-gray-900 dark:text-gray-100
        rounded-lg rounded-bl-sm
        py-3 px-4
        max-w-[70%]
        self-start
        text-base
      `;
  
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };
  
  return (
    <div 
      className={`flex flex-col ${type === 'user' ? 'items-end' : 'items-start'} ${className}`}
    >
      {/* Optional Sender Name */}
      {senderName && (
        <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-1">
          {senderName}
        </span>
      )}
      
      {/* Message Bubble */}
      <div className={bubbleStyles.trim().replace(/\s+/g, ' ')}>
        <p className="whitespace-pre-wrap break-words">
          {content}
        </p>
      </div>
      
      {/* Optional Timestamp */}
      {timestamp && (
        <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 px-1">
          {formatTime(timestamp)}
        </span>
      )}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Message Bubble (User):
 * - Background: blue-600 ✓
 * - Color: white ✓
 * - Border-radius: 8px (with 2px on bottom-right for tail effect) ✓
 * - Padding: 12px 16px ✓
 * - Max-width: 70% ✓
 * - Align-self: flex-end ✓
 * - Font: 16px, Regular ✓
 * 
 * Message Bubble (AI):
 * - Background: gray-100 (light) / gray-700 (dark) ✓
 * - Color: gray-900 (light) / gray-100 (dark) ✓
 * - Border-radius: 8px (with 2px on bottom-left for tail effect) ✓
 * - Padding: 12px 16px ✓
 * - Max-width: 70% ✓
 * - Align-self: flex-start ✓
 * - Font: 16px, Regular ✓
 * 
 * Additional Features:
 * - Optional timestamp display ✓
 * - Optional sender name ✓
 * - Proper text wrapping ✓
 * - Time formatting ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Simple Messages:
 * ```tsx
 * <ChatMessage 
 *   type="user"
 *   content="Show me my top performing links"
 * />
 * 
 * <ChatMessage 
 *   type="ai"
 *   content="Here are your top 5 performing links based on traffic and engagement..."
 * />
 * ```
 * 
 * 2. With Timestamps:
 * ```tsx
 * <ChatMessage 
 *   type="user"
 *   content="What's my link health score?"
 *   timestamp={new Date('2024-01-15T10:30:00')}
 * />
 * 
 * <ChatMessage 
 *   type="ai"
 *   content="Your current link health score is 85."
 *   timestamp={new Date('2024-01-15T10:30:05')}
 * />
 * ```
 * 
 * 3. With Sender Names:
 * ```tsx
 * <ChatMessage 
 *   type="user"
 *   content="Analyze my competitor's backlinks"
 *   senderName="You"
 *   timestamp={new Date()}
 * />
 * 
 * <ChatMessage 
 *   type="ai"
 *   content="I've analyzed your top competitor's backlink profile..."
 *   senderName="LinkDB AI"
 *   timestamp={new Date()}
 * />
 * ```
 */
