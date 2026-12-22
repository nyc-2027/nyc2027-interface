import test from 'node:test';
import assert from 'node:assert/strict';
import { avatarGeometry, initialAvatarView } from '../src/lib/avatar-crop';

test('avatar crops retain horizontal cover and allow bounded vertical headroom',()=>{
  for(const [width,height] of [[4000,3000],[1000,4000],[800,800]]) {
    for(const rotation of [0,90,180,270,360,-90])for(const zoom of [1,2,4,6]) {
      const crop=avatarGeometry(width,height,{zoom,rotation,x:100,y:-100});
      const sideways=crop.view.rotation===90||crop.view.rotation===270;
      const drawnWidth=sideways?crop.height:crop.width, drawnHeight=sideways?crop.width:crop.height;
      assert.ok(drawnWidth>=1&&drawnHeight>=1);
      assert.ok(.5+crop.view.x-drawnWidth/2<=1e-10);
      assert.ok(.5+crop.view.y-drawnHeight/2<=.25+1e-10);
      assert.ok(.5+crop.view.x+drawnWidth/2>=1-1e-10);
      assert.ok(.5+crop.view.y+drawnHeight/2>=.75-1e-10);
      assert.ok(crop.view.zoom>=1&&crop.view.zoom<=4);
    }
  }
});

test('avatars can shrink to 50% and remain movable within the square',()=>{
  const crop=avatarGeometry(2000,2000,{zoom:.5,rotation:0,x:.1,y:-.2});
  assert.equal(crop.width,.5);assert.equal(crop.height,.5);
  assert.equal(crop.view.x,.1);assert.equal(crop.view.y,-.2);
  const clamped=avatarGeometry(2000,2000,{zoom:0,rotation:90,x:100,y:-100});
  assert.equal(clamped.view.zoom,.5);
  assert.equal(clamped.view.x,.25);assert.equal(clamped.view.y,-.5);
});

test('avatar framing resets with headroom and uses output-independent coordinates',()=>{
  const crop=avatarGeometry(4000,2000,initialAvatarView);
  assert.equal(crop.width,2);assert.equal(crop.height,1);
  assert.deepEqual(crop.view,initialAvatarView);
  const moved=avatarGeometry(4000,2000,{zoom:2,rotation:0,x:.4,y:-.2});
  assert.equal(moved.view.x,.4);assert.equal(moved.view.y,-.2);
  for(const size of [500,1000,2000]) assert.equal((size*(.5+moved.view.x))/size,.9);
});

test('a portrait at 66% can move down to reveal the head under the upper frame',()=>{
  const crop=avatarGeometry(2000,3000,{zoom:.66,rotation:0,x:0,y:.2});
  assert.equal(crop.view.y,.2);
  assert.ok(.5+crop.view.y-crop.height/2>.2);
  assert.equal(initialAvatarView.y,.08);
  const rotated=avatarGeometry(2000,3000,{...initialAvatarView,rotation:90});
  assert.equal(rotated.view.y,.08);
});
