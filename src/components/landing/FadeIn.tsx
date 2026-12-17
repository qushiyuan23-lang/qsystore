import React from "react";
import { motion, type HTMLMotionProps, type MotionStyle } from "framer-motion";

type AllowedTag = "div" | "section" | "header" | "nav" | "p" | "h1" | "h2" | "span";

type MotionComponent = React.ComponentType<HTMLMotionProps<"div">>;

const MOTION_TAGS: Record<AllowedTag, MotionComponent> = {
  div: motion.create("div") as MotionComponent,
  section: motion.create("section") as MotionComponent,
  header: motion.create("header") as MotionComponent,
  nav: motion.create("nav") as MotionComponent,
  p: motion.create("p") as MotionComponent,
  h1: motion.create("h1") as MotionComponent,
  h2: motion.create("h2") as MotionComponent,
  span: motion.create("span") as MotionComponent,
};

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  as?: AllowedTag;
  className?: string;
  style?: MotionStyle;
}

export const FadeIn: React.FC<FadeInProps> = ({
  children,
  delay = 0,
  duration = 0.7,
  x = 0,
  y = 30,
  as = "div",
  className = "",
  style,
}) => {
  const MotionTag = MOTION_TAGS[as] ?? MOTION_TAGS.div;

  return (
    <MotionTag
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: "50px", amount: 0 }}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
      style={style}
    >
      {children}
    </MotionTag>
  );
};
