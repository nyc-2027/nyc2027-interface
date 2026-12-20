export type GameScanResult={ok:boolean;name?:string;pointsEarned?:number;pointsTotal?:number;reason?:string;challengeName?:string;awards?:{challengeId:string;points:number}[]};
export function scanFeedback(result:GameScanResult,en:boolean) {
 const subject=result.name?(en?`Connected with ${result.name}`:`Đã kết nối ${result.name}`):result.challengeName|| (en?'QR recorded':'Đã ghi nhận QR');
 const points=result.pointsEarned;
 if(typeof points!=='number')return `${subject}. ${en?'Refresh your Passport to check points.':'Mở lại Passport để kiểm tra điểm.'}`;
 if(points>0)return `${subject} · +${points} XP${result.awards?.length?` (${result.awards.map(a=>`${a.challengeId}: ${a.points>0?'+':''}${a.points}`).join(', ')})`:''}`;
 if(points<0)return `${subject} · ${points} XP. ${en?'Points updated to match recorded progress.':'Điểm được cập nhật theo tiến độ đã ghi nhận.'}`;
 const reason:Record<string,string>={already_recorded:en?'Already recorded. Scanning again does not add XP.':'Đã ghi nhận trước đó. Quét lại không cộng thêm XP.',late:en?'Scanned after the scoring deadline. No XP added.':'Đã qua giờ nhận điểm của nhiệm vụ. Không cộng thêm XP.',no_new_progress:en?'Connection recorded, with no new progress for active challenges: participant limits or already collected Chapter.':'Đã ghi nhận kết nối nhưng không tăng tiến độ nhiệm vụ đang mở: đã đủ lượt hoặc Chapter đã có.',recorded:en?'Recorded, with no new XP.':'Đã ghi nhận, không có XP mới.'};
 return `${subject} · 0 XP. ${reason[result.reason||'']||(en?'No new XP was added. Check your Passport history.':'Không có XP mới. Kiểm tra lịch sử điểm trong Passport.')}`;
}
