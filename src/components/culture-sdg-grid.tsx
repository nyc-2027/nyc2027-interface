import { sdgs,type CulturePublic } from '@/lib/culture-night';

export default function CultureSdgGrid({ state,selected=[],onChange,en=false,chapterId,disabled=false }: { state:CulturePublic|null;selected?:number[];onChange?:(ids:number[])=>void;en?:boolean;chapterId?:number;disabled?:boolean }) {
  return <div className="culture-sdg-grid">{sdgs.map(sdg=>{
    const allocation=state?.allocations.find(a=>a.sdg_id===sdg.id);
    const chapter=state?.chapters.find(c=>c.id===allocation?.chapter_id);
    const taken=!!chapter&&chapter.id!==chapterId;const active=selected.includes(sdg.id);
    const locked=disabled||!state||!onChange||taken||(!active&&selected.length>=3);
    return <button type="button" className={`culture-sdg ${active?'selected':''} ${taken?'taken':''}`} key={sdg.id} style={{'--sdg-color':sdg.color} as React.CSSProperties} disabled={locked} aria-pressed={active} aria-label={`SDG ${sdg.id}: ${en?sdg.en:sdg.vi} · ${chapter?.name||(active?(en?'Selected':'Đang chọn'):(en?'Available':'Còn trống'))}`} onClick={()=>onChange?.(active?selected.filter(id=>id!==sdg.id):[...selected,sdg.id])}>
      <img className="culture-sdg-icon" src={sdg.icon} alt={`SDG ${sdg.id} · ${sdg.en}`} width={240} height={240} loading="lazy" />
      <span className="culture-sdg-title"><b>{String(sdg.id).padStart(2,'0')} · {en?sdg.en:sdg.vi}</b></span>
      <span className="culture-sdg-status">{!state?(en?'Loading…':'Đang tải…'):taken?(en?'Registered':'Đã đăng ký'):active?(en?'✓ Selected':'✓ Đang chọn'):chapter?(en?'Registered':'Đã đăng ký'):(en?'Available':'Còn trống')}</span>
      {chapter&&<span className="culture-sdg-chapter">{chapter.logo_url?<img src={chapter.logo_url} alt={chapter.name} width={48} height={40} loading="lazy" referrerPolicy="no-referrer"/>:<span className="culture-logo-pending" aria-label={en?'Chapter logo pending':'Chờ logo Chi hội'}>JCI</span>}{chapter.name}</span>}
    </button>;
  })}</div>;
}
