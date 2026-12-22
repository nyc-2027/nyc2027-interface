'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { filterChapters, jciChapters } from '@/lib/chapters';
import './chapter-select.css';
export default function ChapterSelect({value,onChange,id,name,required=false,en=false,guest=false}:{value:string;onChange:(value:string)=>void;id?:string;name?:string;required?:boolean;en?:boolean;guest?:boolean}) {
 const generated=useId();const listId=`chapters-${generated}`;const input=useRef<HTMLInputElement>(null);const [open,setOpen]=useState(false);const [query,setQuery]=useState('');const [active,setActive]=useState(0);
 const options=filterChapters(guest?[...jciChapters,'Khách / Guest']:jciChapters,query);
 useEffect(()=>{input.current?.setCustomValidity(required&&!value?(en?'Please choose a Chapter from the list.':'Vui lòng chọn Chapter trong danh sách.'):'');},[required,value,en]);
 useEffect(()=>{if(open)document.getElementById(`${listId}-${active}`)?.scrollIntoView({block:'nearest'});},[active,listId,open]);
 function choose(chapter:string){onChange(chapter);setOpen(false);setQuery('');input.current?.removeAttribute('aria-invalid');input.current?.classList.remove('field-attention');}
 return <div className="chapter-select"><input ref={input} id={id} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open&&options[active]?`${listId}-${active}`:undefined} autoComplete="off" required={required} value={open?query:value} placeholder={en?'Search Chapter…':'Tìm Chapter…'} onFocus={()=>{setOpen(true);setQuery('');setActive(0);}} onBlur={()=>setOpen(false)} onChange={event=>{setQuery(event.target.value);setActive(0);setOpen(true);if(value)onChange('');}} onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();setOpen(false);return;}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);setActive(index=>Math.max(0,Math.min(options.length-1,index+(event.key==='ArrowDown'?1:-1))));}
  if(event.key==='Enter'&&open){event.preventDefault();if(options[active])choose(options[active]);}
 }}/>{name&&<input type="hidden" name={name} value={value}/>}
 {open&&<ul id={listId} role="listbox" className="chapter-options">{options.map((chapter,index)=><li id={`${listId}-${index}`} key={chapter} role="option" aria-selected={value===chapter} className={active===index?'active':''} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setActive(index)} onClick={event=>{event.preventDefault();choose(chapter);}}>{chapter}{value===chapter&&<span aria-hidden="true">✓</span>}</li>)}{!options.length&&<li className="chapter-empty">{en?'No Chapter found':'Không tìm thấy Chapter'}</li>}</ul>}</div>;
}
