export const transfers=[
 {id:'15-airport-1000',date:'15/01/2027',time:'10:00',from:'airport',to:'resort'},
 {id:'15-airport-1500',date:'15/01/2027',time:'15:00',from:'airport',to:'resort'},
 {id:'15-city-0930',date:'15/01/2027',time:'09:30–10:00',from:'city',to:'resort'},
 {id:'15-city-1400',date:'15/01/2027',time:'14:00–14:30',from:'city',to:'resort'},
 {id:'17-airport-1000',date:'17/01/2027',time:'10:00–11:00',from:'resort',to:'airport'},
 {id:'17-airport-1500',date:'17/01/2027',time:'15:00',from:'resort',to:'airport'},
 {id:'17-city-1000',date:'17/01/2027',time:'10:00–11:00',from:'resort',to:'city'},
 {id:'17-city-1500',date:'17/01/2027',time:'15:00',from:'resort',to:'city'},
] as const;
export const transferPlaces={airport:{vi:'Sân bay quốc tế Nội Bài',en:'Noi Bai International Airport'},city:{vi:'Nhà hát Lớn Hà Nội',en:'Hanoi Opera House'},resort:{vi:'Wyndham Grand Vedana Ninh Bình',en:'Wyndham Grand Vedana Ninh Binh'}};
export function transferLabels(ids: readonly string[] = [], en = false) {
 const locale = en ? 'en' : 'vi';
 return ids.flatMap(id => { const trip = transfers.find(row => row.id === id); return trip ? [`${trip.date} · ${trip.time} · ${transferPlaces[trip.from][locale]} → ${transferPlaces[trip.to][locale]}`] : []; });
}
export function validateTransfers(value: unknown): string[] {
 if (value === undefined) return [];
 if (!Array.isArray(value) || value.length > 2 || value.some(id => typeof id !== 'string' || !transfers.some(trip => trip.id === id))) throw new Error('Invalid transfer selection');
 const ids = value as string[];
 for (const date of ['15/01/2027', '17/01/2027']) if (ids.filter(id => transfers.find(trip => trip.id === id)?.date === date).length > 1) throw new Error('Choose one transfer per direction');
 return [...ids].sort((a,b) => transfers.findIndex(trip=>trip.id===a)-transfers.findIndex(trip=>trip.id===b));
}
export const transferContext='Giờ khuyến nghị đón/tiễn (UTC+7): 15/01/2027 Nội Bài → Wyndham: 10:00, 15:00; Nhà hát Lớn Hà Nội → Wyndham: 09:30–10:00, 14:00–14:30. Ngày 17/01/2027 Wyndham → Nội Bài hoặc Nhà hát Lớn Hà Nội: 10:00–11:00, 15:00. Lịch không phải giá vé; xe một chiều chưa có giá công bố.';
