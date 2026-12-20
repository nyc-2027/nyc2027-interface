import test from 'node:test';
import assert from 'node:assert/strict';
import { adminGameTabs, gameChallengeUrl, gameTabUrl, playerGameTabs, resolveGameTab } from '../src/lib/game-tabs';
test('tab URL retains scan tokens, locale paths and anchors without duplicate tab parameters',()=>{
 const next=gameTabUrl('https://nyc2027.jci.vn/en/challenge?scan=abc&tab=passport#game-content','tasks');
 assert.equal(next,'/en/challenge?scan=abc&tab=tasks#game-content');
 assert.equal(new URL(next,'https://nyc2027.jci.vn').searchParams.getAll('tab').length,1);
 assert.equal(gameTabUrl('https://nyc2027.jci.vn/admin/game','reviews'),'/admin/game?tab=reviews');
});
test('challenge deep links retain locale and QR context; returning to a tab clears the detail',()=>{
 const base='https://nyc2027.jci.vn/en/challenge?tab=tasks&scan=abc';
 const detail=gameChallengeUrl(base,'A01');
 assert.equal(detail,'/en/challenge?tab=tasks&scan=abc&challenge=A01');
 assert.equal(gameTabUrl(new URL(detail,base).href,'tasks'),'/en/challenge?tab=tasks&scan=abc');
 assert.equal(gameTabUrl(new URL(detail,base).href,'passport'),'/en/challenge?tab=passport&scan=abc');
 assert.equal(new URL(gameChallengeUrl(new URL(detail,base).href,'A02'),base).searchParams.getAll('challenge').length,1);
});
test('reload/back URL resolves to the correct tab and rejects unknown or cross-area tabs',()=>{
 assert.equal(resolveGameTab('ranking',playerGameTabs,'passport'),'ranking');
 assert.equal(resolveGameTab('quiz',adminGameTabs,'players'),'quiz');
 assert.equal(resolveGameTab('players',playerGameTabs,'passport'),'passport');
 assert.equal(resolveGameTab('unknown',adminGameTabs,'players'),'players');
 assert.equal(resolveGameTab(null,playerGameTabs,'passport'),'passport');
});
