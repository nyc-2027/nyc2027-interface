import test from 'node:test';
import assert from 'node:assert/strict';
import { jciChapters,filterChapters } from '../src/lib/chapters';
import { transfers,transferContext } from '../src/lib/transfers';
test('chapters follow the supplied founding order and retain legacy values',()=>{
 assert.deepEqual(jciChapters.slice(0,5),['JCI East Saigon','JCI South Saigon','JCI Central Saigon','JCI Hà Nội','JCI Khánh Hoà']);
 assert.deepEqual(jciChapters.slice(-5),['JCI Trevi','JCI Hội An','JCI Green','Junior','Senator']);
 assert.equal(new Set(jciChapters).size,19);
 assert.deepEqual(filterChapters(jciChapters,'thanglong'),['JCI Thăng Long']);
 assert.deepEqual(filterChapters(jciChapters,'khanh hoa'),['JCI Khánh Hoà']);
 assert.deepEqual(filterChapters(jciChapters,'DA NANG'),['JCI Đà Nẵng']);
});
test('transfer schedule matches all eight poster rows including outbound pickup windows',()=>{
 assert.equal(transfers.length,8);
 assert.deepEqual(transfers.filter(row=>row.date==='15/01/2027').map(row=>row.time),['10:00','15:00','09:30–10:00','14:00–14:30']);
 assert.deepEqual(transfers.filter(row=>row.date==='17/01/2027').map(row=>[row.time,row.from,row.to]),[['10:00–11:00','resort','airport'],['15:00','resort','airport'],['10:00–11:00','resort','city'],['15:00','resort','city']]);
 assert.match(transferContext,/khuyến nghị/);assert.match(transferContext,/một chiều chưa có giá/);
});
