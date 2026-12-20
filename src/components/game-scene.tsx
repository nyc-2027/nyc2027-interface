'use client';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
export default function GameScene({ scene, children, id }: { scene:string;children:ReactNode;id?:string }) {
 const reduced=useReducedMotion();
 return <AnimatePresence mode="wait" initial={false}><motion.div id={id} key={scene} className="game-content" initial={{opacity:0,y:reduced?0:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:-6}} transition={{duration:reduced?0:.18,ease:[.22,1,.36,1]}}>{children}</motion.div></AnimatePresence>;
}
