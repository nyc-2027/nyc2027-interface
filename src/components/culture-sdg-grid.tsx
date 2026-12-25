import { sdgs,type CulturePublic } from '@/lib/culture-night';

export default function CultureSdgGrid({ state,selected=[],onChange,en=false,disabled=false }: { state:CulturePublic|null;selected?:number[];onChange?:(ids:number[])=>void;en?:boolean;chapterId?:number;disabled?:boolean }) {
  return <div className="culture-sdg-grid">{sdgs.map(sdg=>{
    const chapterIds=new Set(state?.allocations.filter(a=>a.sdg_id===sdg.id).map(a=>a.chapter_id));
    const chapters=state?.chapters.filter(c=>chapterIds.has(c.id))??[];
    const active=selected.includes(sdg.id);
    const locked=disabled||!state||!onChange||(!active&&selected.length>=3);
    return <button type="button" className={`culture-sdg ${active?'selected':''}`} key={sdg.id} style={{'--sdg-color':sdg.color} as React.CSSProperties} disabled={locked} aria-pressed={active} aria-label={`SDG ${sdg.id}: ${en?sdg.en:sdg.vi} · ${active?(en?'Selected':'Đang chọn'):(en?'Included in every draw':'Có trong mọi lượt bốc')}${chapters.length?' · '+chapters.map(c=>c.name).join(', '):''}`} onClick={()=>onChange?.(active?selected.filter(id=>id!==sdg.id):[...selected,sdg.id])}>
      <img className="culture-sdg-icon" src={sdg.icon} alt={`SDG ${sdg.id} · ${sdg.en}`} width={240} height={240} loading="lazy" />
      <span className="culture-sdg-title"><b>{String(sdg.id).padStart(2,'0')} · {en?sdg.en:sdg.vi}</b></span>
      <span className="culture-sdg-status">{!state?(en?'Loading…':'Đang tải…'):active?(en?'✓ Selected':'✓ Đang chọn'):chapters.length?(en?`${chapters.length} chapter(s) drawn`:`${chapters.length} Chi hội đã bốc`):(en?'Included in every draw':'Có trong mọi lượt bốc')}</span>
      {chapters.map(chapter=><span className="culture-sdg-chapter" key={chapter.id}>{chapter.logo_url?<img src={chapter.logo_url} alt={chapter.name} width={48} height={40} loading="lazy" referrerPolicy="no-referrer"/>:<span className="culture-logo-pending" aria-label={en?'Chapter logo pending':'Chờ logo Chi hội'}>JCI</span>}{chapter.name}</span>)}
    </button>;
  })}</div>;
}
