'use client';
import { Compass, Ticket, Users, Clock3, ShieldCheck, Flag, Gift, MessageCircle } from './icon';

const icons = { passport: Ticket, tasks: Flag, qr: Ticket, scan: Compass, connections: Users, ranking: Gift, history: Clock3, players: Users, reviews: ShieldCheck, quiz: MessageCircle, settings: Compass };
export type GameNavItem = { id: string; label: string; description?: string; count?: number };
export default function GameNavigation({ items, active, onChange, label }: { items: GameNavItem[]; active: string; onChange: (id:string)=>void; label: string }) {
  return <nav className="game-navigation" aria-label={label}>{items.map(item=>{
    const Icon=icons[item.id as keyof typeof icons] || Compass;
    return <button key={item.id} aria-current={active===item.id?'page':undefined} onClick={()=>onChange(item.id)}>
      <Icon size={19} loop={false}/><span>{item.label}{item.description&&<small>{item.description}</small>}</span>
      {item.count!==undefined&&item.count>0&&<b className="game-nav-count">{item.count}</b>}
    </button>;
  })}</nav>;
}
