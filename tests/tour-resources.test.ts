import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TourResources from '../src/components/tour-resources';
import ChatMarkdown from '../src/components/chat-markdown';
import { TOUR_CATALOG_URL, tourKnowledge } from '../src/lib/tour-resources';
import { safeChatLink } from '../src/lib/chat-links';
import { eventChatContext } from '../src/lib/chat';

test('tour resources show only the catalog link in VI and EN',()=>{
 for(const en of [false,true]){
  const html=renderToStaticMarkup(createElement(TourResources,{en,compact:true}));
  assert.ok(html.includes(TOUR_CATALOG_URL));assert.ok(!html.includes('docs.google.com/spreadsheets'));
  assert.ok(html.includes(en?'Tour catalog':'Catalog giới thiệu tour'));
  assert.equal((html.match(/rel="noopener noreferrer"/g)||[]).length,1);
 }
});

test('bot renders known tour links as clickable links and rejects other documents and unsafe destinations',()=>{
 for(const link of [TOUR_CATALOG_URL]){
  assert.equal(safeChatLink(link),link);
  const html=renderToStaticMarkup(createElement(ChatMarkdown,{text:`[Tour](${link})`,animate:false,onTyping:()=>{}}));
  assert.ok(html.includes('<a href='));assert.ok(html.includes(link));
 }
 for(const link of ['https://docs.google.com/spreadsheets/d/1BzwL7NtbJNStESeuBOOo06m-g9uC5OUvwCpfm_5ccZk/edit?gid=1#gid=1','javascript:alert(1)','https://drive.google.com/file/d/unapproved/view','https://docs.google.com/spreadsheets/d/other/edit','https://nyc2027.jci.vn.evil.example/dang-ky','https://attacker@nyc2027.jci.vn/dang-ky','https://example.org','https://nyc2027.jci.vn/admin'])assert.equal(safeChatLink(link),null);
 assert.equal(safeChatLink('/dang-ky'),'https://nyc2027.jci.vn/dang-ky');
});

test('bot has concise curated tour knowledge without operating costs or implied event bookings',()=>{
 for(const locale of ['vi','en'] as const){const context=eventChatContext(locale);assert.ok(context.includes(tourKnowledge));assert.ok(!context.includes('1BzwL7NtbJNStESeuBOOo06m-g9uC5OUvwCpfm_5ccZk'));assert.ok(context.length<16500);}
 assert.match(tourKnowledge,/Vạn Phúc/);assert.match(tourKnowledge,/walking tour/);assert.match(tourKnowledge,/không phải lịch đã chốt/);
 assert.ok(!tourKnowledge.includes('thù lao'));assert.ok(!tourKnowledge.includes('Lợi nhuận'));assert.ok(!tourKnowledge.includes('1.750.000'));
});
