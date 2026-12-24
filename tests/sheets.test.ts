import test from 'node:test';
import assert from 'node:assert/strict';
import { planSheetWrite, registrationSheetRow, sheetHeaders, sheetRange } from '../src/lib/sheets-data';
import type { AdminRegistration } from '../src/lib/admin-registrations';

const row:AdminRegistration={id:'NYC27-1234567890ABCDEF',created_at:'2026-12-18T03:00:00Z',reported_at:null,receipt_path:null,status:'confirmed',order_data:{id:'NYC27-1234567890ABCDEF',name:'=IMPORTXML("private")',email:'guest@example.invalid',phone:'0901234567',chapter:'JCI Hà Nội',note:'+123',member:'member',tier:'priority',addons:['golf','pickleball','afterparty'],total:495,currency:'USD',internationalPackageId:'delegate',quantity:1,status:'pending',createdAt:''},payment_data:{amount:12870000,transferContent:'JCITL NYC 1234567890ABCDEF'}};

test('sheet exports group Early counts and per-person credits without moving columns',()=>{
 const cells=registrationSheetRow({...row,order_data:{...row.order_data,currency:'VND',earlyImpactor:true,earlyImpactorCount:3,quantity:20}});
 assert.equal(cells[21],'Có · 3 người');assert.equal(cells[22],2097000);
});
test('sheet row preserves text, current payment status and EN extras without tokens or private receipt paths',()=>{
 const cells=registrationSheetRow({...row,receipt_path:'private/receipt.png'});
 assert.equal(cells.length,sheetHeaders.length);assert.equal(cells[2],row.order_data.name);
 assert.equal(cells[4],'0901234567');assert.equal(cells[16],'Đã xác nhận');
 assert.match(String(cells[10]),/After party/);assert.match(String(cells[10]),/Pickleball/);
 assert.equal(cells[17],'Có');assert.ok(!JSON.stringify(cells).includes('private/receipt.png'));
 assert.equal(cells[12],495);assert.equal(cells[13],'USD');
});

test('sheets retain chosen transfer routes without changing existing column positions',()=>{
 const cells=registrationSheetRow({...row,order_data:{...row.order_data,transfers:['15-city-0930','17-airport-1500']}});
 assert.match(String(cells[10]),/09:30–10:00/);
 assert.match(String(cells[10]),/Nhà hát Lớn Hà Nội/);
 assert.match(String(cells[10]),/17\/01\/2027 · 15:00/);
 assert.equal(cells.length,sheetHeaders.length);
});
test('upsert finds moved IDs and reuses rows after an ambiguous successful write instead of duplicating',()=>{
 const old={...row,id:'NYC27-AAAAAAAAAAAAAAAA'};
 const first=planSheetWrite("BTC's Sheet",sheetHeaders,[[old.id]], [row]);
 assert.equal(first.data[1].range,"'BTC''s Sheet'!A3:W3");
 const retry=planSheetWrite("BTC's Sheet",sheetHeaders,[[row.id],[old.id]],[row]);
 assert.equal(retry.data[1].range,"'BTC''s Sheet'!A2:W2");
 assert.equal(retry.requiredRows,3);
 assert.equal(sheetRange('Đăng ký','A1:U1'),"'Đăng ký'!A1:U1");
});
test('sync refuses foreign headers and duplicate registration IDs',()=>{
 assert.throws(()=>planSheetWrite('Registrations',['Foreign sheet'],[],[row]),/HEADER_MISMATCH/);
 assert.throws(()=>planSheetWrite('Registrations',sheetHeaders,[[row.id],[row.id]],[row]),/DUPLICATE_ID/);
 const plan=planSheetWrite('Registrations',[],[],[row]);assert.equal(plan.requiredRows,2);assert.equal(plan.data[0].values[0].length,23);
});

test('legacy sheets upgrade by appending Early Impactor columns; old rows and no-night tickets use current fields',()=>{
 const domestic={...row,order_data:{...row.order_data,currency:'VND' as const,internationalPackageId:undefined,programTicket:'none' as const,earlyImpactor:true,total:301000,quantity:4,addons:['tour16']}};
 const plan=planSheetWrite('Registrations',sheetHeaders.slice(0,21),[[row.id]],[domestic]);
 const cells=plan.data[1].values[0];
 assert.equal(plan.data[1].range,"'Registrations'!A2:W2");
 assert.match(String(cells[9]),/Không tham gia/);assert.match(String(cells[10]),/Sáng 16/);
 assert.equal(cells[21],'Có');assert.equal(cells[22],699000);
 // The current DB total is already net of credit; do not subtract again or multiply by quantity.
 assert.equal(cells[12],301000);
 const historical=registrationSheetRow(row);assert.equal(historical[21],'Không');assert.equal(historical[22],0);
});
