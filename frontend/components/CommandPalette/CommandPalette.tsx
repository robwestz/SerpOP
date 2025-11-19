'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { X, Search } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Command, getCommands, searchCommands, groupCommandsBySection, commandSections } from '@/lib/commands';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any; // Current user for conditional commands
}

export function CommandPalette({ isOpen, onClose, user }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Get all commands
  const allCommands = getCommands(router, user);

  // Filter commands based on conditions
  const availableCommands = allCommands.filter(
    (cmd) => !cmd.condition || cmd.condition()
  );

  // Search and filter commands
  const filteredCommands = query
    ? searchCommands(availableCommands, query)
    : availableCommands;

  // Group by section
  const groupedCommands = groupCommandsBySection(filteredCommands);

  // Get sections in priority order
  const orderedSections = commandSections
    .filter((section) => groupedCommands[section.id]?.length > 0)
    .sort((a, b) => a.priority - b.priority);

  // Flatten commands for keyboard navigation
  const flatCommands = orderedSections.flatMap((section) =>
    groupedCommands[section.id] || []
  );

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Focus input when dialog opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Scroll selected item into view
  useEffect(() => {
    const selectedElement = listRef.current?.querySelector(
      `[data-index="${selectedIndex}"]`
    );
    selectedElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedIndex]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < flatCommands.length - 1 ? prev + 1 : prev
          );
          break;

        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
          break;

        case 'Enter':
          e.preventDefault();
          if (flatCommands[selectedIndex]) {
            executeCommand(flatCommands[selectedIndex]);
          }
          break;

        case 'Escape':
          e.preventDefault();
          onClose();
          break;

        default:
          break;
      }
    },
    [flatCommands, selectedIndex, onClose]
  );

  // Execute command
  const executeCommand = async (command: Command) => {
    try {
      await command.action();
      onClose();
      setQuery('');
    } catch (error) {
      console.error('Command execution failed:', error);
    }
  };

  // Handle command click
  const handleCommandClick = (command: Command, index: number) => {
    setSelectedIndex(index);
    executeCommand(command);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-2xl p-0 gap-0 overflow-hidden"
        aria-label="Command Palette"
      >
        {/* Search Input */}
        <div className="flex items-center border-b border-gray-200 px-4 py-3">
          <Search className="h-5 w-5 text-gray-400 mr-3" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent text-base outline-none placeholder-gray-400"
            placeholder="Search commands or type a keyword..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Search commands"
            aria-autocomplete="list"
            aria-controls="command-list"
            aria-activedescendant={`command-${selectedIndex}`}
          />
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close command palette"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Command List */}
        <div
          ref={listRef}
          id="command-list"
          className="max-h-96 overflow-y-auto p-2"
          role="listbox"
        >
          {flatCommands.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">
              No commands found for "{query}"
            </div>
          ) : (
            orderedSections.map((section, sectionIndex) => {
              const sectionCommands = groupedCommands[section.id];
              if (!sectionCommands || sectionCommands.length === 0) return null;

              // Calculate flat index for this section
              const sectionStartIndex = orderedSections
                .slice(0, sectionIndex)
                .reduce((sum, s) => sum + (groupedCommands[s.id]?.length || 0), 0);

              return (
                <div key={section.id} className="mb-3">
                  {/* Section Header */}
                  <div className="px-3 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {section.label}
                  </div>

                  {/* Commands in Section */}
                  <div className="space-y-0.5">
                    {sectionCommands.map((command, cmdIndex) => {
                      const flatIndex = sectionStartIndex + cmdIndex;
                      const isSelected = flatIndex === selectedIndex;

                      return (
                        <button
                          key={command.id}
                          data-index={flatIndex}
                          id={`command-${flatIndex}`}
                          role="option"
                          aria-selected={isSelected}
                          className={`
                            w-full flex items-center justify-between px-3 py-2 rounded-lg
                            transition-colors text-left
                            ${
                              isSelected
                                ? 'bg-blue-50 text-blue-900'
                                : 'text-gray-700 hover:bg-gray-50'
                            }
                          `}
                          onClick={() => handleCommandClick(command, flatIndex)}
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {/* Icon */}
                            {command.icon && (
                              <span
                                className="text-xl flex-shrink-0"
                                aria-hidden="true"
                              >
                                {command.icon}
                              </span>
                            )}

                            {/* Label & Description */}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm truncate">
                                {command.label}
                              </div>
                              {command.description && (
                                <div className="text-xs text-gray-500 truncate mt-0.5">
                                  {command.description}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Shortcut */}
                          {command.shortcut && (
                            <div
                              className="ml-3 flex-shrink-0 text-xs text-gray-400 font-mono bg-gray-100 px-2 py-1 rounded"
                              aria-label={`Keyboard shortcut: ${command.shortcut}`}
                            >
                              {command.shortcut}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-4 py-2 bg-gray-50 text-xs text-gray-500 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-1.5 py-0.5 bg-white border border-gray-300 rounded text-gray-700 font-mono">↑</kbd>{' '}
              <kbd className="px-1.5 py-0.5 bg-white border border-gray-300 rounded text-gray-700 font-mono">↓</kbd>{' '}
              to navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 bg-white border border-gray-300 rounded text-gray-700 font-mono">↵</kbd>{' '}
              to select
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 bg-white border border-gray-300 rounded text-gray-700 font-mono">esc</kbd>{' '}
              to close
            </span>
          </div>
          <div>
            {flatCommands.length} {flatCommands.length === 1 ? 'command' : 'commands'}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
