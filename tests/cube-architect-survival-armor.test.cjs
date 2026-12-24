const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');

const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const main=read('games/cube3d/cube-architect.js');
const world=read('games/cube3d/cube-architect-world.js');
const adapter=read('games/cube3d/cube-architect-avatar.js');
const avatar=read('app/features/avatar/avatar-v4-runtime.js');
const html=read('games/cube3d/index.html');
const avatarHtml=read('avatar-studio.html');

test('survival exposes padded and iron armor plus shields as craftable gear',()=>{
  for(const id of [
    'paddedHelmet','paddedChest','paddedLegs','paddedBoots','woodShield',
    'ironHelmet','ironChest','ironLegs','ironBoots','ironShield'
  ]){
    assert.ok(world.includes("id:'"+id+"'"),id+' recipe');
    assert.ok(main.includes(id),id+' runtime item');
  }
  assert.match(main,/const SURVIVAL_GEAR_DEFS=/);
  assert.match(main,/head:''.*chest:''.*legs:''.*feet:''.*shield:''/);
});

test('armor and shields equip, save, load and reduce real survival damage',()=>{
  assert.match(main,/function equipSurvivalGear/);
  assert.match(main,/function unequipSurvivalGear/);
  assert.match(main,/function survivalProtection/);
  assert.match(main,/Math\.min\(\.65/);
  assert.match(main,/survivalDamageCarry\+=rawAmount\*\(1-protection\)/);
  assert.match(main,/version:15/);
  assert.match(main,/equipment:\{\.\.\.survivalEquipment\}/);
  assert.match(main,/damageCarry:survivalDamageCarry/);
  assert.match(main,/savedEquipment=data\.equipment/);
});

test('survival equipment UI has five explicit slots and armor HUD',()=>{
  assert.match(html,/id="survivalArmor"/);
  assert.match(html,/id="survivalEquipmentPanel"/);
  for(const slot of ['head','chest','legs','feet','shield'])
    assert.match(html,new RegExp('data-gear-slot="'+slot+'"'));
  assert.match(main,/updateSurvivalEquipmentUi/);
});

test('Cube Architect passes temporary combat gear to the public Kidscade avatar renderer',()=>{
  assert.doesNotThrow(()=>new Function(adapter));
  assert.match(adapter,/combatGear=null/);
  assert.match(adapter,/renderPreviewFrame\?\.\(mode,frameTime,\{combatGear:combatGear\|\|null,elapsed:!!actionMode\}\)/);
  assert.match(main,/survivalCombatAppearance\(\)/);
  assert.match(main,/api\.animate\(freeAvatarRoot,now,moving,onGround\|\|freeFlying,motion,freeAvatarActionAt\(now\),survivalCombatAppearance\(\)\)/);
});

test('V4 renderer accepts temporary combat gear without permanent wardrobe writes',()=>{
  assert.doesNotThrow(()=>new Function(avatar));
  assert.match(avatar,/options\?\.combatGear/);
  assert.match(avatar,/props\?\.weapon/);
  assert.match(avatar,/props\?\.shield/);
  assert.doesNotMatch(avatar,/localStorage\.setItem/);
  assert.doesNotMatch(main,/KidscadeAvatarShop\.setState/);
});

test('avatar schema stays compatible while renderer cache is refreshed',()=>{
  assert.match(avatar,/kidscade_avatar_v4/);
  assert.match(avatarHtml,/avatar-v4\.html/);
  assert.match(html,/cube-architect-world\.js\?v=20261007-homestead2/);
  assert.match(html,/cube-architect-avatar\.js\?v=20261006-armor1/);
  assert.match(html,/cube-architect\.js\?v=20261007-homestead4/);
});
