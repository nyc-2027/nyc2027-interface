import test from 'node:test';
import assert from 'node:assert/strict';
import { scanFeedback } from '../src/lib/game-scan-feedback';
test('scan feedback reports the awarded delta and actual challenge rather than generic success',()=>{
 assert.match(scanFeedback({ok:true,pointsEarned:40,awards:[{challengeId:'M01',points:25},{challengeId:'M02',points:15}],name:'Guest'},false),/\+40 XP.*M01: \+25.*M02: \+15/);
 assert.match(scanFeedback({ok:true,pointsEarned:30,challengeName:'Early Bird'},true),/Early Bird.*\+30 XP/);
});
test('zero-point scans explain duplicates, missed deadlines and scoring limits',()=>{
 for(const [reason,pattern] of [['already_recorded',/trước đó/],['late',/qua giờ/],['no_new_progress',/tiến độ/]] as const){const value=scanFeedback({ok:true,pointsEarned:0,reason},false);assert.match(value,/0 XP/);assert.match(value,pattern);}
 assert.match(scanFeedback({ok:true,pointsEarned:0,reason:'already_recorded'},true),/Scanning again does not add XP/);
 assert.ok(!scanFeedback({ok:true},false).includes('+'));
});
