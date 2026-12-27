'use client';

import type { ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export interface FadeInProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  yOffset?: number;
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.45,
  yOffset = 16,
  className = '',
  ...props
}: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerContainerProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.08,
  delayChildren = 0.05,
  className = '',
  ...props
}: StaggerContainerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  yOffset?: number;
}

export function StaggerItem({
  children,
  yOffset = 14,
  className = '',
  ...props
}: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: yOffset },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.4, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface HoverCardProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
}

export function HoverCard({
  children,
  className = '',
  ...props
}: HoverCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={`transition-colors duration-200 hover:border-[var(--color-secondary)]/50 hover:shadow-[var(--shadow-md)] ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface TextRevealProps {
  text: string;
  className?: string;
  delay?: number;
}

export function TextReveal({
  text,
  className = '',
  delay = 0,
}: TextRevealProps) {
  const words = text.split(' ');

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden">
          <motion.span
            className="inline-block"
            initial={{
              opacity: 0,
              y: '100%',
              clipPath: 'inset(0 0 100% 0)',
            }}
            animate={{
              opacity: 1,
              y: '0%',
              clipPath: 'inset(0 0 0% 0)',
            }}
            transition={{
              duration: 0.45,
              delay: delay + idx * 0.04,
              ease: EASE_OUT_EXPO,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
