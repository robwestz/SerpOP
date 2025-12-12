/**
 * PageTransition Component
 * 
 * Animated page transitions using Motion (Framer Motion)
 * Provides smooth fade and slide animations between pages
 * 
 * @component
 * @example
 * ```tsx
 * <PageTransition mode="fade">
 *   <Dashboard />
 * </PageTransition>
 * ```
 */

import { motion, AnimatePresence } from 'motion/react';
import { ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
  mode?: 'fade' | 'slide' | 'scale';
  direction?: 'left' | 'right' | 'up' | 'down';
  duration?: number;
}

export default function PageTransition({ 
  children, 
  mode = 'fade',
  direction = 'right',
  duration = 0.3
}: PageTransitionProps) {
  
  const getVariants = () => {
    switch (mode) {
      case 'slide':
        const slideDistance = 20;
        const slideMap = {
          left: { x: -slideDistance },
          right: { x: slideDistance },
          up: { y: -slideDistance },
          down: { y: slideDistance }
        };
        
        return {
          initial: { 
            opacity: 0, 
            ...slideMap[direction]
          },
          animate: { 
            opacity: 1, 
            x: 0, 
            y: 0
          },
          exit: { 
            opacity: 0, 
            ...slideMap[direction]
          }
        };
        
      case 'scale':
        return {
          initial: { opacity: 0, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.95 }
        };
        
      case 'fade':
      default:
        return {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 }
        };
    }
  };
  
  const variants = getVariants();
  
  return (
    <motion.div
      initial="initial"
      animate="animate"
      exit="exit"
      variants={variants}
      transition={{ duration }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Wrapper component for AnimatePresence
 * Use this to wrap your page content for transitions
 */
interface AnimatedPageProps {
  children: ReactNode;
  pageKey: string;
  mode?: 'fade' | 'slide' | 'scale';
  direction?: 'left' | 'right' | 'up' | 'down';
}

export function AnimatedPage({ children, pageKey, mode = 'fade', direction = 'right' }: AnimatedPageProps) {
  return (
    <AnimatePresence mode="wait">
      <PageTransition key={pageKey} mode={mode} direction={direction}>
        {children}
      </PageTransition>
    </AnimatePresence>
  );
}
