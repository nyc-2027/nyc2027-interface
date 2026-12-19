export default function GameSkeleton({kind='passport',en=false}:{kind?:'passport'|'admin'|'qr'|'ranking';en?:boolean}) {
 return <div className={`game-skeleton game-skeleton-${kind}`} role="status" aria-busy="true" aria-label={en?'Loading…':'Đang tải…'}><div aria-hidden="true">
  {kind==='qr'?<><div className="game-skeleton-line short"/><div className="game-skeleton-code"/><div className="game-skeleton-line"/></>:<>
   <div className="game-skeleton-line short"/><div className="game-skeleton-line title"/>
   <div className="game-skeleton-summary">{Array.from({length:kind==='admin'?4:3},(_,i)=><div key={i}><div className="game-skeleton-line"/><div className="game-skeleton-line title"/></div>)}</div>
   <div className="game-skeleton-rows">{Array.from({length:kind==='ranking'?6:4},(_,i)=><div className="game-skeleton-row" key={i}><span/><div><div className="game-skeleton-line"/><div className="game-skeleton-line short"/></div><div className="game-skeleton-line short"/></div>)}</div>
  </>}
 </div></div>;
}
