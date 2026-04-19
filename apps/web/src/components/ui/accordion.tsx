'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccordionProps {
  children: React.ReactNode;
  className?: string;
  type?: 'single' | 'multiple';
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

interface AccordionItemProps {
  children: React.ReactNode;
  value: string;
  className?: string;
}

interface AccordionTriggerProps {
  children: React.ReactNode;
  className?: string;
}

interface AccordionContentProps {
  children: React.ReactNode;
  className?: string;
}

const AccordionContext = React.createContext<{
  openItems: string[];
  toggleItem: (value: string) => void;
  type: 'single' | 'multiple';
} | null>(null);

const useAccordion = () => {
  const context = React.useContext(AccordionContext);
  if (!context) {
    throw new Error('Accordion components must be used within an Accordion');
  }
  return context;
};

const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(
  ({ children, className, type = 'single', defaultValue, value, onValueChange }, ref) => {
    const [openItems, setOpenItems] = React.useState<string[]>(
      defaultValue ? [defaultValue] : []
    );

    const isControlled = value !== undefined;
    const currentOpenItems = isControlled ? (value ? [value] : []) : openItems;

    const toggleItem = (itemValue: string) => {
      if (isControlled) {
        onValueChange?.(currentOpenItems.includes(itemValue) ? '' : itemValue);
        return;
      }

      setOpenItems((prev) => {
        if (type === 'single') {
          return prev.includes(itemValue) ? [] : [itemValue];
        }
        return prev.includes(itemValue)
          ? prev.filter((v) => v !== itemValue)
          : [...prev, itemValue];
      });
    };

    return (
      <AccordionContext.Provider value={{ openItems: currentOpenItems, toggleItem, type }}>
        <div ref={ref} className={cn('', className)}>
          {children}
        </div>
      </AccordionContext.Provider>
    );
  }
);
Accordion.displayName = 'Accordion';

const AccordionItemContext = React.createContext<{ value: string } | null>(null);

const useAccordionItem = () => {
  const context = React.useContext(AccordionItemContext);
  if (!context) {
    throw new Error('AccordionItem components must be used within an Accordion');
  }
  return context;
};

const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ children, value, className }, ref) => {
    return (
      <AccordionItemContext.Provider value={{ value }}>
        <div ref={ref} className={cn('border-b', className)}>
          {children}
        </div>
      </AccordionItemContext.Provider>
    );
  }
);
AccordionItem.displayName = 'AccordionItem';

const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  ({ children, className }, ref) => {
    const { value } = useAccordionItem();
    const { openItems, toggleItem } = useAccordion();
    const isOpen = openItems.includes(value);

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => toggleItem(value)}
        className={cn(
          'flex flex-1 items-center justify-between w-full py-4 font-medium transition-all hover:underline',
          className
        )}
      >
        {children}
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>
    );
  }
);
AccordionTrigger.displayName = 'AccordionTrigger';

const AccordionContent = React.forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ children, className }, ref) => {
    const { value } = useAccordionItem();
    const { openItems } = useAccordion();
    const isOpen = openItems.includes(value);

    if (!isOpen) return null;

    return (
      <div ref={ref} className={cn('pb-4 pt-0', className)}>
        {children}
      </div>
    );
  }
);
AccordionContent.displayName = 'AccordionContent';

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
