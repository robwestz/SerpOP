/**
 * AI Chat Page
 * 
 * Full AI assistant interface with chat functionality and feature highlights.
 * Max-width container (1024px) for optimal reading experience.
 * Filters context based on selected project.
 * 
 * @page
 * @example
 * ```tsx
 * <AIChat selectedProject={selectedProject} />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md AI Chat Page specification
 */

import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import ChatContainer from '../ai/ChatContainer';
import Card from '../common/Card';
import { Project } from '../common/ProjectSelector';

interface Message {
  id: string | number;
  type: 'user' | 'ai';
  content: string;
  timestamp?: Date;
}

interface AIChatProps {
  selectedProject?: Project | null;
}

export default function AIChat({ selectedProject }: AIChatProps) {
  /**
   * Chat State Management
   */
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      type: 'ai',
      content: 'Hej! Jag är din AI SEO-assistent. Hur kan jag hjälpa dig idag?',
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  
  /**
   * Handle sending new messages
   * In production, this would call an AI API
   */
  const handleSendMessage = async (content: string) => {
    // Add user message
    const userMessage: Message = {
      id: Date.now(),
      type: 'user',
      content,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    // Simulate AI response delay
    setTimeout(() => {
      const aiResponses = [
        'Baserat på din länkprofil ser jag att du har en bra grundläggande struktur. Låt mig analysera detta djupare...',
        'Det är en intressant fråga! Enligt min analys av din data skulle jag rekommendera att fokusera på att diversifiera dina ankartexter.',
        'Jag har analyserat din konkurrentsituation. Det finns flera möjligheter att förbättra din position genom strategiska backlinks.',
        'Din länkhälsa är för närvarande på en god nivå. Här är några specifika åtgärder du kan vidta för att förbättra ytterligare...',
        'Tack för frågan! Låt mig ge dig en detaljerad analys av de riskfaktorer jag identifierat i din länkprofil.'
      ];
      
      const randomResponse = aiResponses[Math.floor(Math.random() * aiResponses.length)];
      
      const aiMessage: Message = {
        id: Date.now() + 1,
        type: 'ai',
        content: randomResponse,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, aiMessage]);
      setIsLoading(false);
    }, 1500);
  };
  
  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section - Gradient text title */}
      <div className="mb-6">
        <h1 className="text-4xl font-bold mb-3">
          <span className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
            🤖 AI SEO Assistant
          </span>
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Ställ frågor om din länkprofil, få strategiska råd och upptäck optimeringsmöjligheter
        </p>
      </div>
      
      {/* AI Chat Component - Full width, 600px minimum height */}
      <div className="mb-8">
        <ChatContainer
          messages={messages}
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
        />
      </div>
      
      {/* Feature Cards Row - 3 columns grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Dataanalys - Blue gradient */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
          <div className="text-center p-4">
            <div className="text-4xl mb-3">📊</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Dataanalys
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Djupgående analys av din länkprofil och konkurrentdata
            </p>
          </div>
        </Card>
        
        {/* Strategiråd - Purple gradient */}
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
          <div className="text-center p-4">
            <div className="text-4xl mb-3">💡</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Strategiråd
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Personliga rekommendationer för att förbättra din SEO
            </p>
          </div>
        </Card>
        
        {/* Riskdetektering - Green gradient */}
        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
          <div className="text-center p-4">
            <div className="text-4xl mb-3">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Riskdetektering
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Upptäck potentiella problem innan de påverkar din ranking
            </p>
          </div>
        </Card>
      </div>
      
      {/* Tip Banner - Yellow background */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-yellow-900 dark:text-yellow-100 mb-1">
              Tips för bästa resultat
            </p>
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              Var så specifik som möjligt i dina frågor. Istället för "Hur mår min webbplats?" 
              fråga "Vilka är mina 3 största SEO-risker just nu?" eller "Hur kan jag förbättra 
              min ankartextdiversitet?"
            </p>
          </div>
        </div>
      </div>
      
      {/* Example Questions Section */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Exempel på frågor du kan ställa
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            'Hur är min länkhälsa jämfört med branschgenomsnittet?',
            'Vilka domäner borde jag fokusera på för backlinks?',
            'Finns det några misstänkta länkmönster i min profil?',
            'Hur kan jag förbättra min Domain Authority?',
            'Vilka konkurrenter har bättre länkprofiler än mig?',
            'Vad är mina största SEO-svagheter just nu?'
          ].map((question, index) => (
            <button
              key={index}
              onClick={() => handleSendMessage(question)}
              className="text-left p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
            >
              <p className="text-sm text-gray-700 dark:text-gray-300">
                "{question}"
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Layout Structure:
 * 
 * Max-width container: 1024px (centered) ✓
 * 
 * 1. Hero Section ✓
 *    - Gradient text title: "🤖 AI SEO Assistant" ✓
 *    - Font: 36px, Bold ✓
 *    - Subtitle in Swedish ✓
 *    - Margin-bottom: 24px ✓
 * 
 * 2. AI Chat Component ✓
 *    - Full width ✓
 *    - Height: 600px minimum ✓
 * 
 * 3. Feature Cards Row ✓
 *    - Grid: 3 columns (1 on mobile) ✓
 *    - Gap: 16px ✓
 *    - Margin-top: 32px ✓
 *    - Cards with gradient backgrounds: ✓
 *      a. Dataanalys (Blue gradient) ✓
 *      b. Strategiråd (Purple gradient) ✓
 *      c. Riskdetektering (Green gradient) ✓
 * 
 * 4. Tip Banner ✓
 *    - Full width ✓
 *    - Yellow background ✓
 *    - Margin-top: 24px ✓
 *    - Contains tips text with icon ✓
 * 
 * Additional Features:
 * - Max-width container (1024px) ✓
 * - Gradient text title ✓
 * - Swedish subtitle ✓
 * - ChatContainer integration ✓
 * - 3 feature cards with gradients ✓
 * - Emoji icons for features ✓
 * - Tip banner with lightbulb icon ✓
 * - Example questions section ✓
 * - Clickable question buttons ✓
 * - Dark mode support ✓
 * - Responsive layout ✓
 */