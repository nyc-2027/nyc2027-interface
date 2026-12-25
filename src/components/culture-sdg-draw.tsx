'use client';
import { useEffect,useRef,useState,type CSSProperties } from 'react';
import { sdgs } from '@/lib/culture-night';

// The reels are decorative. Only the committed server result is ever revealed.
export default function CultureSdgDraw({count,result,en,onComplete}:{count:number;result:number[]|null;en:boolean;onComplete:()=>void}) {
  const [revealed,setRevealed]=useState(false);
  const started=useRef<number|null>(null);const completed=useRef(onComplete);completed.current=onComplete;
  const stage=useRef<HTMLElement>(null);
  useEffect(()=>{started.current=performance.now();stage.current?.focus({preventScroll:true});stage.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});},[]);
  useEffect(()=>{
    if(!result)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let finish:ReturnType<typeof setTimeout>|undefined;
    const timer=setTimeout(()=>{setRevealed(true);finish=setTimeout(()=>completed.current(),reduced?0:1100+count*250);},reduced?0:Math.max(0,3200-(performance.now()-(started.current??performance.now()))));
    return()=>{clearTimeout(timer);clearTimeout(finish);};
  },[result,count]);
  return <section ref={stage} tabIndex={-1} className={`culture-draw ${revealed?'is-revealed':'is-spinning'}`} aria-label={en?'SDG random draw':'Bốc thăm SDGs ngẫu nhiên'}>
    <div className="culture-draw-orbit" aria-hidden="true"/>
    <p className="culture-draw-eyebrow">17 COLORS · ONE SHARED IMPACT</p>
    <h3>{revealed?(en?'Your chapter’s colors':'Sắc màu của Chi hội bạn'):(en?'Let your impact unfold':'Khơi mở sắc màu tác động')}</h3>
    <p className="culture-draw-status" role="status">{revealed?(en?'Registration confirmed. These SDGs have been saved for your chapter.':'Đăng ký thành công. Các SDGs đã được lưu cho Chi hội.'):(en?'Drawing from all 17 SDGs; chapters may share the same goals. Your result is confirmed only after registration succeeds.':'Đang bốc từ đủ 17 SDGs; các Chi hội có thể trùng mục tiêu. Kết quả được xác nhận khi đăng ký thành công.')}</p>
    <div className="culture-draw-slots" style={{'--draw-count':count} as CSSProperties}>
      {Array.from({length:count},(_,index)=>{
        const sdg=result?sdgs[result[index]-1]:null;
        return <div key={index} className="culture-draw-slot" style={{'--slot':index,'--result-color':sdg?.color??'#eec878'} as CSSProperties}>
          <div className="culture-draw-card">
            <div className="culture-draw-front" aria-hidden="true"><div className="culture-draw-reel">{[...sdgs,...sdgs].map((item,i)=><img src={sdgs[(i+index*5)%17].icon} alt="" width={240} height={240} key={i} draggable={false}/>)}</div><span className="culture-draw-question">?</span><span className="culture-draw-scan"/></div>
            <div className="culture-draw-back" aria-hidden={!revealed}>{sdg&&<img src={sdg.icon} alt={revealed?`SDG ${sdg.id} · ${en?sdg.en:sdg.vi}`:''} width={240} height={240}/>}</div>
          </div>
          <div className="culture-draw-caption">{revealed&&sdg?<><span>SDG {String(sdg.id).padStart(2,'0')}</span><strong>{en?sdg.en:sdg.vi}</strong></>:<span>{en?'Color':'Sắc màu'} 0{index+1}</span>}</div>
        </div>;
      })}
    </div>
    {revealed&&<div className="culture-draw-confetti" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{'--piece':i,'--piece-color':sdgs[i%17].color} as CSSProperties}/>)}</div>}
    <p className="culture-draw-footnote">{revealed?(en?'One chapter. One performance. A shared impact.':'Một Chi hội. Một tiết mục. Chung tác động.'):(en?'All 17 SDGs have an equal chance. No rerolls after confirmation.':'Cả 17 SDGs có cơ hội như nhau. Không bốc lại sau khi xác nhận.')}</p>
  </section>;
}
