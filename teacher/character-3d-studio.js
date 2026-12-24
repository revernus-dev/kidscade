import * as THREE from '../assets/vendor/three-r160/three.module.js';
import {clone as cloneRiggedScene} from '../assets/vendor/three-r160/addons/utils/SkeletonUtils.js';
import {OUTFIT_LIBRARY,OUTFIT_STYLES,createOutfitPack} from './chibi-outfit-pack.js';
import {ACCESSORY_STYLES,ACCESSORY_COUNT,ACCESSORY_SLOTS,ACCESSORY_CONFLICTS,createAccessoryPack,applyAccessoryFit as applyRiggedAccessoryFit} from './chibi-accessory-pack.js';

import {
  CHIBI_ACCOUNT_CATALOG,CHIBI_ACCOUNT_DEFAULTS,
  sanitizeChibiAccountAvatar,isChibiAccountClothed
} from '../chibi/account-avatar-policy.mjs';

window.__kc3dStudioModuleReady=true;
const accountMode=new URLSearchParams(location.search).get('mode');
const accountStudio=accountMode==='account'||accountMode==='preview';
const accountPreview=accountMode==='preview';
let accountServerAvatar=null;
const ACCOUNT_REQUIRED=['hair','top','bottom','shoes'];
const ACCOUNT_OPTIONAL=['hat','face','bag','neck','wrist'];


const ADMIN_KEY_NAME='kc_teacher_admin_key';
const CHIBI_ASSET_URL='/assets/game/chibi/ChibiCharactersV1.2/ChibiCharacters/glb/allinonepr.glb';
const CHIBI_SOURCE='Styloo Chibi Characters v1.2';
const CHIBI_LICENSE='CC0-1.0';
const TARGET_HEIGHT=1.22;
const $=id=>document.getElementById(id);

const FEMALE_BASE_NODES=['character_low','eyelashes','eyes','tooth'];
const MALE_BASE_NODES=['kidscade_male_body','kidscade_male_eyes','kidscade_male_brows','tooth'];
const BASE_VARIANT_NODES=[...new Set([...FEMALE_BASE_NODES,...MALE_BASE_NODES])];
const BASE_NODES=FEMALE_BASE_NODES;
const MALE_HAIR_STYLES=[
  'kidscade_male_hair_short','kidscade_male_hair_crop','kidscade_male_hair_sidepart',
  'kidscade_male_hair_textured','kidscade_male_hair_fringe','kidscade_male_hair_undercut',
  'kidscade_male_hair_round','kidscade_male_hair_swept',
  'kidscade_male_hair_spiky','kidscade_male_hair_wave','kidscade_male_hair_mullet','kidscade_male_hair_comma'
];
const FEMALE_HAIR_STYLES=[
  'hairone','hairT','hairtail','hairtailknight','hairvariant','hairvariant.001',
  'chibi_female_hair_bob','chibi_female_hair_layered',
  'chibi_female_hair_curl','chibi_female_hair_hime','chibi_female_hair_pixie','chibi_female_hair_twintail'
];
const HAIR_NODES=[...FEMALE_HAIR_STYLES,...MALE_HAIR_STYLES];
const OUTFIT_NODES=OUTFIT_STYLES.map(style=>style.id);

const PRESETS={
  base:[...FEMALE_BASE_NODES],
  male:[...MALE_BASE_NODES,'kidscade_male_hair_short','kidscade_male_tshirt','kidscade_male_shorts','shoe'],
  hoodie:[...FEMALE_BASE_NODES,'hairvariant','kidscade_hoodie_blue','pants','shoe'],
  student:[...BASE_NODES,'hairvariant','shirt','skirt','shoe','bag'],
  merchant:[...BASE_NODES,'hairone','chemise','pants','bottes','hat'],
  archer:[...BASE_NODES,'hairvariant.001','greenoutfit','greenoutfitbelt','greenoutfitneckless','bottesgreen'],
  ninja:[...BASE_NODES,'hairtail','ninjassuit','ninjassuitmask','ninjassuitshoe','ninjassuitthigh','ninjasuitshort'],
  knight:[...BASE_NODES,'hairtailknight','amorarm','amorplastron','armorceinturethighs','armorhelmet','armorknees','armorlegs','armorshoe','armorskirt','armorthigh','ceinture']
};

const PART_LABELS={
  amorarm:'갑옷 팔',amorplastron:'갑옷 흉갑',armorceinturethighs:'갑옷 허리',
  armorhelmet:'기사 투구',armorknees:'무릎 갑옷',armorlegs:'다리 갑옷',armorshoe:'갑옷 신발',
  armorskirt:'갑옷 스커트',armorthigh:'허벅지 갑옷',bag:'학생 가방',bottes:'상인 부츠',
  bottesgreen:'궁수 부츠',ceinture:'기사 벨트',chemise:'상인 셔츠',greenoutfit:'궁수 의상',
  greenoutfitbelt:'궁수 벨트',greenoutfitneckless:'궁수 목걸이',hairone:'단정한 헤어',
  hairT:'T 헤어',hairtail:'포니테일',hairtailknight:'기사 헤어',hairvariant:'학생 헤어',
  'hairvariant.001':'궁수 헤어',hat:'상인 모자',ninjassuit:'닌자 상의',ninjassuitmask:'닌자 마스크',
  ninjassuitshoe:'닌자 신발',ninjassuitthigh:'닌자 허벅지',ninjasuitshort:'닌자 하의',
  pants:'상인 바지',shirt:'학생 셔츠',shoe:'학생 신발',skirt:'학생 치마',
  kidscade_hoodie_blue:'파란 후드티',
  kidscade_male_hair_short:'남자 짧은 머리',
  kidscade_male_tshirt:'남자 기본 티셔츠',
  kidscade_male_shorts:'남자 기본 반바지',
  kidscade_male_hair_crop:'크롭컷',kidscade_male_hair_sidepart:'가르마',
  kidscade_male_hair_textured:'텍스처 숏컷',kidscade_male_hair_fringe:'덮은 머리',
  kidscade_male_hair_undercut:'언더컷',kidscade_male_hair_round:'라운드컷',
  kidscade_male_hair_swept:'스윕 헤어',
  kidscade_male_hair_spiky:'스파이키 숏컷',
  kidscade_male_hair_wave:'웨이브 헤어',
  kidscade_male_hair_mullet:'울프컷',
  kidscade_male_hair_comma:'쉼표 가르마',
  chibi_female_hair_bob:'둥근 단발',chibi_female_hair_layered:'레이어드',
  chibi_female_hair_curl:'컬리 헤어',
  chibi_female_hair_hime:'히메컷',
  chibi_female_hair_pixie:'픽시컷',
  chibi_female_hair_twintail:'트윈테일',
  ...Object.fromEntries(OUTFIT_STYLES.map(style=>[style.id,style.label])),
  ...Object.fromEntries(ACCESSORY_STYLES.map(style=>[style.id,style.label]))
};

// Fit means compatible with the current body geometry, never a restriction on identity.
const PART_CATEGORY={};
for(const name of HAIR_NODES)PART_CATEGORY[name]='hair';
for(const style of OUTFIT_STYLES)PART_CATEGORY[style.id]=style.category;
for(const style of ACCESSORY_STYLES)PART_CATEGORY[style.id]=style.category;
for(const name of ['shirt','chemise','greenoutfit','ninjassuit','amorplastron','kidscade_hoodie_blue','kidscade_male_tshirt'])PART_CATEGORY[name]='top';
for(const name of ['skirt','pants','ninjasuitshort','armorlegs','armorskirt','kidscade_male_shorts'])PART_CATEGORY[name]='bottom';
for(const name of ['shoe','bottes','bottesgreen','ninjassuitshoe','armorshoe'])PART_CATEGORY[name]='shoes';
for(const name of ['bag','hat','ninjassuitmask','armorhelmet','greenoutfitbelt','greenoutfitneckless','ceinture'])PART_CATEGORY[name]='accessory';
// Preserve legacy costume parts under 기타 without swelling the curated v5.2
// 6-top/4-bottom lists. They remain available to old preset users.
for(const name of ['chemise','greenoutfit','ninjassuit','amorplastron','pants','ninjasuitshort','armorlegs','armorskirt'])PART_CATEGORY[name]='costume';
const LEGACY_OUTFIT_SLOTS={chemise:'top',greenoutfit:'top',ninjassuit:'top',amorplastron:'top',pants:'bottom',ninjasuitshort:'bottom',armorlegs:'bottom',armorskirt:'bottom'};
const LEGACY_ACCESSORY_SLOTS={hat:'hat',armorhelmet:'hat',ninjassuitmask:'face',bag:'bag'};
const LEGACY_SHOE_IDS=['shoe','bottes','bottesgreen','ninjassuitshoe','armorshoe'];
const ACCESSORY_STYLE_MAP=new Map(ACCESSORY_STYLES.map(style=>[style.id,style]));
const ACCESSORY_SLOT=name=>ACCESSORY_STYLE_MAP.get(name)?.slot||LEGACY_ACCESSORY_SLOTS[name]||null;
// Strict geometry-fit ownership, not a visual suggestion. Source outfit pieces
// (merchant/archer/ninja/knight) fit the original female Chibi body ONLY.
// New v5.3 wearables and basic shoes are the sole explicitly shared items.
const MALE_FIT_PARTS=new Set([
  ...MALE_HAIR_STYLES,'kidscade_male_tshirt','kidscade_male_shorts',
  ...OUTFIT_STYLES.filter(style=>style.fit==='male').map(style=>style.id)
]);
const SHARED_FIT_PARTS=new Set(['shoe',...ACCESSORY_STYLES.map(style=>style.id)]);
const FEMALE_FIT_PARTS=new Set([
  ...FEMALE_HAIR_STYLES,'kidscade_hoodie_blue',
  ...OUTFIT_STYLES.filter(style=>style.fit==='female').map(style=>style.id),
  'amorarm','amorplastron','armorceinturethighs','armorhelmet',
  'armorknees','armorlegs','armorshoe','armorskirt','armorthigh',
  'bag','bottes','bottesgreen','ceinture','chemise','greenoutfit',
  'greenoutfitbelt','greenoutfitneckless','hat','ninjassuit',
  'ninjassuitmask','ninjassuitshoe','ninjassuitthigh','ninjasuitshort',
  'pants','shirt','skirt'
]);
const FIT_PARTS={male:MALE_FIT_PARTS,female:FEMALE_FIT_PARTS,shared:SHARED_FIT_PARTS};
const PART_FIT=name=>MALE_FIT_PARTS.has(name)?'male':
  FEMALE_FIT_PARTS.has(name)?'female':SHARED_FIT_PARTS.has(name)?'shared':null;
for(const name of Object.keys(PART_LABELS)){
  const owners=Object.entries(FIT_PARTS).filter(([,names])=>names.has(name));
  if(owners.length!==1)throw Error('Unclassified or duplicated Chibi fit part: '+name);
}
const PRESET_FIT=Object.fromEntries(Object.keys(PRESETS).map(name=>[
  name,name==='male'?'male':'female'
]));
const PART_GROUP=name=>PART_CATEGORY[name]||'costume';
const WARDROBE_CATEGORIES=['hair','top','bottom','shoes','accessory','costume'];
const WARDROBE_CATEGORY_LABELS={hair:'헤어',top:'상의',bottom:'하의',shoes:'신발',accessory:'액세서리',costume:'기타'};
const TOGGLE_NODES=Object.keys(PART_LABELS);
const TRACKED_PART_NODES=[...new Set([...BASE_VARIANT_NODES,...TOGGLE_NODES])];
const BODY_FIT_BASE_NODES={male:MALE_BASE_NODES,female:FEMALE_BASE_NODES};

const CLIP_LABELS={
  anim_iddle:'IDLE','anim_iddle.001':'IDLE ALT',anim_walk:'WALK',anim_run:'RUN',
  anim_jump:'JUMP',anim_flip:'FLIP',anim_push:'PUSH',anim_crouch:'CROUCH',
  anim_crouchiddle:'CROUCH IDLE',anim_uncrouch:'STAND',anim_dying:'DYING',
  iddleanim_:'IDLE','iddle.001anim_':'IDLE ALT',walkanim_:'WALK',runanim_:'RUN',
  jumpanim_:'JUMP',flipanim_:'FLIP',pushanim_:'PUSH',crouchanim_:'CROUCH',
  crouchiddleanim_:'CROUCH IDLE',uncrouchanim_:'STAND',dyinganim_:'DYING'
};

let scene,camera,renderer,controls;
let avatarRoot=null,sourceScene=null,primarySkinnedMesh=null,skeletonHelper=null,mixer=null;
// Both scenes share immutable garment geometries but never a Bone or Skeleton instance.
let rigScenes={male:null,female:null};
let animations=[],activeAction=null,activeClip='',currentPreset='male',activeView='threeQuarter';
let activeBodyFit='male',activeWardrobeCategory='hair';
let maleWalkClips=new Map(),maleRunClips=new Map();
let originalMaterials=new Map();
let loaded=false;
const thumbnailCache=new Map();
let thumbnailToken=0;
let thumbnailTarget=null;
const originalHatHair=new WeakMap();
const hatSafeHair=new WeakMap();
let lastAccessoryFit='';
let lastTime=performance.now();
// Instrumentation is only reachable from a local browser audit; production auth remains unchanged.
const localVisualAudit=/^(?:localhost|127\.0\.0\.1)$/.test(location.hostname)
  &&new URLSearchParams(location.search).get('audit')==='1';

function setStatus(text,error=false){
  const el=$('status');
  if(!el)return;
  el.textContent=text;
  el.className='status'+(error?' error':'');
}

function setAssetStatus(text,error=false){
  const el=$('chibiAssetStatus');
  if(!el)return;
  el.textContent=text;
  el.className='asset-status'+(error?' error':'');
}

function setReady(ready){
  loaded=!!ready;
  $('exportGlb').disabled=!ready;
  $('exportSpec').disabled=!ready;
  if($('saveAccountChibi'))$('saveAccountChibi').disabled=!ready;
  $('chibiHair').disabled=!ready;
  $('chibiUnlit').disabled=!ready;
  document.querySelectorAll('[data-chibi-preset],[data-view],[data-quick-clip],[data-quick-view],[data-quick-speed]').forEach(el=>el.disabled=!ready);
  // Disabled buttons must stay disabled across load/reset when they belong
  // to the OTHER workspace. setReady(true) may not revive hidden presets.
  document.querySelectorAll('[data-chibi-preset]').forEach(button=>{
    const allowed=PRESET_FIT[button.dataset.chibiPreset]===activeBodyFit;
    button.hidden=!allowed;
    button.disabled=!ready||!allowed;
  });
}

function showAssetError(message){
  setReady(false);
  const box=$('assetMissing');
  box.classList.remove('hidden');
  box.innerHTML=message;
  setAssetStatus('Chibi GLB 로드 실패',true);
  setStatus('Chibi 에셋이 없어 제작실을 시작할 수 없습니다.',true);
  $('rigBadge').textContent='Chibi GLB 없음';
  $('polyBadge').textContent='0 triangles';
  $('clipBadge').textContent='0 clips';
}

function clearAssetError(){
  $('assetMissing').classList.add('hidden');
  $('assetMissing').textContent='';
}

function adminKey(){
  try{return sessionStorage.getItem(ADMIN_KEY_NAME)||''}catch(_){return ''}
}

async function authorize(){
  if(accountStudio){
    try{
      let response=await fetch('/api/account/me',{credentials:'same-origin',cache:'no-store'});
      let data=await response.json().catch(()=>({}));
      if(!response.ok||!data.ok||!data.account){
        response=await fetch('/api/teacher/auth/me',{credentials:'same-origin',cache:'no-store'});
        data=await response.json().catch(()=>({}));
      }
      if(!response.ok||!data.ok||!data.account){
        $('gateText').textContent='3D 아바타는 계정 로그인 후 이용할 수 있어요.';
        return false;
      }
      if(data.account.role!=='teacher'){
        $('gateText').textContent='학생용 3D 아바타는 종료되었습니다. 키즈케이드에서 내 캐릭터를 꾸며 주세요.';
        return false;
      }
      accountServerAvatar=sanitizeChibiAccountAvatar(data.state?.chibiAvatar);
      document.body.classList.add(accountPreview?'kc-account-preview':'kc-account-editor');
      $('gate').classList.add('hidden');
      $('studio').classList.remove('hidden');
      return true;
    }catch(_){
      $('gateText').textContent='계정 상태를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.';
      return false;
    }
  }
  const key=adminKey();
  if(!key){
    $('gateText').innerHTML='전역 관리자 로그인이 필요합니다. <a href="/teacher/">관리자 화면에서 로그인</a>한 뒤 다시 열어 주세요.';
    return false;
  }
  try{
    const response=await fetch('/api/teacher/overview',{
      credentials:'same-origin',
      headers:{authorization:'Bearer '+key}
    });
    const body=await response.json().catch(()=>({}));
    if(!response.ok||!body.ok||body.scope!=='global'){
      $('gateText').innerHTML='전역 관리자 권한을 확인하지 못했습니다. <a href="/teacher/">관리자 화면으로 돌아가기</a>';
      return false;
    }
    $('gate').classList.add('hidden');
    $('studio').classList.remove('hidden');
    return true;
  }catch(_){
    $('gateText').textContent='관리자 권한 확인 중 네트워크 오류가 발생했습니다.';
    return false;
  }
}

function createOrbitControls(camera,domElement){
  const target=new THREE.Vector3(0,TARGET_HEIGHT*.52,0);
  let theta=.72,phi=1.12,radius=2.7;
  let minDistance=.8,maxDistance=5,maxPolarAngle=Math.PI*.49;
  const pointers=new Map();
  let previousPinch=0;

  const syncFromCamera=()=>{
    const offset=camera.position.clone().sub(target);
    radius=Math.max(.01,offset.length());
    theta=Math.atan2(offset.x,offset.z);
    phi=Math.acos(THREE.MathUtils.clamp(offset.y/radius,-1,1));
  };

  const update=()=>{
    radius=THREE.MathUtils.clamp(radius,minDistance,maxDistance);
    phi=THREE.MathUtils.clamp(phi,.10,maxPolarAngle);
    const sin=Math.sin(phi);
    camera.position.set(
      target.x+radius*sin*Math.sin(theta),
      target.y+radius*Math.cos(phi),
      target.z+radius*sin*Math.cos(theta)
    );
    camera.lookAt(target);
  };

  domElement.addEventListener('pointerdown',event=>{
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    domElement.setPointerCapture?.(event.pointerId);
    if(pointers.size===2){
      const p=[...pointers.values()];
      previousPinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
    }
  });

  domElement.addEventListener('pointermove',event=>{
    const previous=pointers.get(event.pointerId);
    if(!previous)return;
    const next={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,next);

    if(pointers.size===1){
      theta-=(next.x-previous.x)*.008;
      phi-=(next.y-previous.y)*.008;
      update();
      return;
    }

    if(pointers.size===2){
      const p=[...pointers.values()];
      const pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
      if(previousPinch>0&&pinch>0){
        radius*=previousPinch/pinch;
        update();
      }
      previousPinch=pinch;
    }
  });

  const release=event=>{
    pointers.delete(event.pointerId);
    previousPinch=0;
    try{domElement.releasePointerCapture?.(event.pointerId)}catch(_){}
  };
  domElement.addEventListener('pointerup',release);
  domElement.addEventListener('pointercancel',release);
  domElement.addEventListener('wheel',event=>{
    event.preventDefault();
    radius*=Math.exp(event.deltaY*.0011);
    update();
  },{passive:false});

  syncFromCamera();
  update();

  return {
    target,update,syncFromCamera,
    get minDistance(){return minDistance},set minDistance(v){minDistance=v;update()},
    get maxDistance(){return maxDistance},set maxDistance(v){maxDistance=v;update()},
    get maxPolarAngle(){return maxPolarAngle},set maxPolarAngle(v){maxPolarAngle=v;update()}
  };
}

function initScene(){
  const canvas=$('view');
  scene=new THREE.Scene();
  const stageColor=accountStudio?0xf7efe8:0x1d2935;
  scene.background=new THREE.Color(stageColor);
  scene.fog=new THREE.Fog(stageColor,6,11);

  camera=new THREE.PerspectiveCamera(38,1,.01,40);
  camera.position.set(1.7,1.25,2.2);

  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  scene.add(new THREE.HemisphereLight(0xf3f8ff,0x56616a,2.1));
  const sun=new THREE.DirectionalLight(0xffffff,2.8);
  sun.position.set(3,5,4);
  sun.castShadow=true;
  scene.add(sun);

  const floor=new THREE.Mesh(
    new THREE.CircleGeometry(3.3,48),
    new THREE.MeshStandardMaterial({color:accountStudio?0xe9ddd4:0x52636d,roughness:.98,metalness:0})
  );
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.006;
  floor.receiveShadow=true;
  scene.add(floor);

  const grid=new THREE.GridHelper(6,30,0x81929f,0x465863);
  grid.position.y=.002;
  if(!accountStudio)scene.add(grid);

  controls=createOrbitControls(camera,canvas);
  controls.minDistance=.75;
  controls.maxDistance=4.5;
  controls.maxPolarAngle=Math.PI*.49;

  addEventListener('resize',resize);
  resize();
}

function resize(){
  if(!renderer)return;
  const rect=$('view').getBoundingClientRect();
  const w=Math.max(1,Math.floor(rect.width));
  const h=Math.max(1,Math.floor(rect.height));
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
}

function isEffectivelyVisible(object,root){
  let current=object;
  while(current&&current!==root){
    if(current.visible===false)return false;
    current=current.parent;
  }
  return root?.visible!==false;
}

function countVisibleTriangles(root){
  let total=0;
  root?.traverse?.(object=>{
    if(!object.isMesh||!object.geometry||!isEffectivelyVisible(object,root))return;
    total+=object.geometry.index
      ?object.geometry.index.count/3
      :(object.geometry.getAttribute('position')?.count||0)/3;
  });
  return Math.round(total);
}

function visibleBounds(root){
  const box=new THREE.Box3();
  const temp=new THREE.Box3();
  let found=false;
  root.updateMatrixWorld(true);
  root.traverse(object=>{
    if(!object.isMesh||!object.geometry||!isEffectivelyVisible(object,root))return;
    if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
    if(!object.geometry.boundingBox)return;
    temp.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
    box.union(temp);
    found=true;
  });
  return found?box:null;
}

function normalizeRuntimeNodeName(name){
  const raw=String(name||'');
  const sanitized=THREE.PropertyBinding?.sanitizeNodeName
    ?THREE.PropertyBinding.sanitizeNodeName(raw)
    :raw.split('.').join('').split(':').join('').split('/').join('').split('[').join('').split(']').join('').split(' ').join('_');
  return sanitized.toLowerCase();
}

function getNode(name){
  if(!sourceScene)return null;
  const direct=sourceScene.getObjectByName(name);
  if(direct)return direct;

  const wanted=normalizeRuntimeNodeName(name);
  let found=null;
  sourceScene.traverse(object=>{
    if(found)return;
    if(normalizeRuntimeNodeName(object.name)===wanted)found=object;
  });
  return found;
}

function setNodeVisible(name,visible){
  const object=getNode(name);
  if(object)object.visible=!!visible;
}


// A source GLB is normalized and fitted once. SkeletonUtils then creates a
// *separate hierarchy* for the male workspace; both retain the same 78 source
// bone names / animations, but they never share live pose state.
function inspectRig(root){
  const ownedBones=new Set();
  const referencedBones=new Set();
  const invalidBindings=[];
  if(!root)return {ownedBones,referencedBones,invalidBindings:['missing-scene']};
  root.traverse(node=>{if(node.isBone)ownedBones.add(node);});
  root.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    if(!node.skeleton?.bones?.length){
      invalidBindings.push('missing-skeleton:'+node.name);
      return;
    }
    for(const bone of node.skeleton.bones){
      referencedBones.add(bone);
      if(!ownedBones.has(bone)){
        invalidBindings.push('foreign-bone:'+node.name+':'+(bone?.name||'undefined'));
        break;
      }
    }
  });
  return {ownedBones,referencedBones,invalidBindings};
}

function rigIntegrityIssues(){
  if(!rigScenes.male||!rigScenes.female)return ['rig-scenes-not-initialized'];
  const active=rigScenes[activeBodyFit];
  const inactive=rigScenes[activeBodyFit==='male'?'female':'male'];
  const male=inspectRig(rigScenes.male),female=inspectRig(rigScenes.female);
  const issues=[
    ...male.invalidBindings.map(error=>'male:'+error),
    ...female.invalidBindings.map(error=>'female:'+error)
  ];
  if(sourceScene!==active||active?.parent!==avatarRoot||inactive?.parent===avatarRoot)
    issues.push('active-rig-scene-mismatch');
  if(mixer?.getRoot()!==active)issues.push('animation-mixer-target-mismatch');
  if(male.referencedBones.size!==78||female.referencedBones.size!==78)
    issues.push('unexpected-rig-bone-count');
  for(const bone of male.referencedBones){
    if(female.referencedBones.has(bone)){
      issues.push('male-female-shared-bone:'+bone.name);
      break;
    }
  }
  return issues;
}

function activateRigScene(fit){
  const next=rigScenes[fit];
  if(!next||!avatarRoot)throw Error('No independent Chibi rig for '+fit);
  if(sourceScene===next)return;
  mixer?.stopAllAction();
  if(mixer&&sourceScene)mixer.uncacheRoot(sourceScene);
  activeAction=null;
  activeClip='';
  if(sourceScene?.parent===avatarRoot)avatarRoot.remove(sourceScene);
  sourceScene=next;
  avatarRoot.add(next);
  sourceScene.updateMatrixWorld(true);
  mixer=new THREE.AnimationMixer(sourceScene);
  if(skeletonHelper){
    scene.remove(skeletonHelper);
    skeletonHelper.geometry.dispose();
    skeletonHelper.material.dispose();
  }
  skeletonHelper=new THREE.SkeletonHelper(sourceScene);
  skeletonHelper.visible=$('showBones').checked;
  skeletonHelper.material.depthTest=false;
  skeletonHelper.material.transparent=true;
  skeletonHelper.material.opacity=.88;
  scene.add(skeletonHelper);
  primarySkinnedMesh=choosePrimarySkinnedMesh();
}

// A character with male-fit shorts and a female body (or two separate
// shirts) may technically export, but produces ripped or doubled cloth.
const GARMENT_SLOT=name=>LEGACY_OUTFIT_SLOTS[name]||(
  ['top','bottom'].includes(PART_GROUP(name))?PART_GROUP(name):null
);
function sanitizeFitVisibility(){
  const removed=[];
  const expected=new Set(BODY_FIT_BASE_NODES[activeBodyFit]);
  for(const name of BASE_VARIANT_NODES){
    const node=getNode(name);
    if(node&&!expected.has(name)&&node.visible){
      node.visible=false;removed.push(name);
    }
  }
  // Every item must be explicitly owned by the selected body or be shared.
  // Includes hair, costumes, legacy boots/hats, and parts not shown in UI.
  for(const name of TOGGLE_NODES){
    const node=getNode(name);
    if(node?.visible&&!compatiblePart(name)){
      node.visible=false;removed.push(name);
    }
  }
  return removed;
}
function fitIntegrityIssues(){
  const expected=new Set(BODY_FIT_BASE_NODES[activeBodyFit]);
  const requiredBody=activeBodyFit==='male'?'kidscade_male_body':'character_low';
  return [
    ...(!getNode(requiredBody)?.visible?['missing-body:'+requiredBody]:[]),
    ...BASE_VARIANT_NODES.filter(name=>getNode(name)?.visible&&!expected.has(name)),
    ...TOGGLE_NODES.filter(name=>getNode(name)?.visible&&!compatiblePart(name)),
    ...rigIntegrityIssues()
  ];
}

function sanitizeGarmentLayers(preferred=''){
  const removed=[];
  const visible=TOGGLE_NODES.filter(name=>getNode(name)?.visible);
  // Do not silently choose the incompatible shirt just because it appears
  // last in the catalog. Always remove clothes for the *other body fit*.
  for(const name of visible){
    if((GARMENT_SLOT(name)||HAIR_NODES.includes(name))&&!compatiblePart(name)){
      setNodeVisible(name,false);
      removed.push(name);
    }
  }
  const winners=new Map();
  for(const name of TOGGLE_NODES){
    const node=getNode(name),slot=GARMENT_SLOT(name);
    if(!slot||!node?.visible||!compatiblePart(name))continue;
    // The armor skirt is a decorative part of the original knight ensemble.
    // It may accompany armor legs, unlike two independent full pants.
    if(currentPreset==='knight'&&['armorlegs','armorskirt'].includes(name))
      continue;
    if(!winners.has(slot)||name===preferred)winners.set(slot,name);
  }
  for(const name of TOGGLE_NODES){
    const node=getNode(name),slot=GARMENT_SLOT(name);
    if(!slot||!node?.visible)continue;
    if(currentPreset==='knight'&&['armorlegs','armorskirt'].includes(name))
      continue;
    if(winners.get(slot)!==name){setNodeVisible(name,false);removed.push(name);}
  }
  return removed;
}

function equipmentSlot(name){
  return ACCESSORY_SLOT(name)||(LEGACY_SHOE_IDS.includes(name)?'shoes':null);
}

/** Reject unsupported combinations even when an old preset or import makes
 * two pieces visible without going through the new selection checkboxes.
 */
function resolveAccessoryConflicts(preferred=''){
  const visible=TOGGLE_NODES.filter(name=>equipmentSlot(name)&&getNode(name)?.visible);
  const winners=new Map();
  // A just-tapped item beats the previously equipped item in that slot.
  for(const name of visible){
    const slot=equipmentSlot(name);
    if(!winners.has(slot)||name===preferred)winners.set(slot,name);
  }
  const removed=[];
  for(const name of visible){
    if(winners.get(equipmentSlot(name))!==name){
      setNodeVisible(name,false);
      removed.push(name);
    }
  }
  return removed;
}
function hatSafeGeometry(mesh){
  const original=originalHatHair.get(mesh)||mesh.geometry;
  if(!originalHatHair.has(mesh))originalHatHair.set(mesh,original);
  if(hatSafeHair.has(mesh))return hatSafeHair.get(mesh);
  // Keep fringe and sideburns; taper only the topmost crown and back bulk
  // into the hollow portion of the selected cap. No source mesh is mutated.
  const geometry=original.clone();
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  const p=geometry.getAttribute('position');
  const center=bounds.getCenter(new THREE.Vector3());
  const height=Math.max(.001,bounds.max.y-bounds.min.y);
  const smooth=(a,b,v)=>{
    const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const crown=smooth(.55,.93,(y-bounds.min.y)/height);
    const front=Math.max(0,(z-center.z)/(Math.max(.001,bounds.max.z-center.z)));
    const keepFringe=1-smooth(.32,.84,front);
    const amount=crown*(.36+.64*keepFringe);
    p.setXYZ(i,
      center.x+(x-center.x)*(1-.105*amount),
      y-height*.075*amount,
      center.z+(z-center.z)*(1-.085*amount)
    );
  }
  p.needsUpdate=true;
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  hatSafeHair.set(mesh,geometry);
  return geometry;
}

/** Skin is never deleted. For hats, replace the active *render geometry* with
 * a reversible crown-reduced clone; shoes and legacy shoe overlays are handled
 * by the equipment-slot conflict resolver. Mouth remains beneath a mask.
 */
function applyHideMasks(){
  const headpiece=ACCESSORY_STYLES.find(style=>
    style.slot==='hat'&&style.kind!=='headphones'&&getNode(style.id)?.visible);
  const hatOn=!!headpiece||!!getNode('hat')?.visible||!!getNode('armorhelmet')?.visible;
  let patched=0;
  for(const name of HAIR_NODES){
    const mesh=getNode(name);
    if(!mesh?.isSkinnedMesh)continue;
    const original=originalHatHair.get(mesh)||mesh.geometry;
    if(!originalHatHair.has(mesh))originalHatHair.set(mesh,original);
    const candidate=hatOn&&mesh.visible?hatSafeGeometry(mesh):original;
    if(mesh.geometry!==candidate){mesh.geometry=candidate;patched++;}
  }
  return {hatOn,patched};
}
function applyAccessoryFit(preferred=''){
  const incompatible=sanitizeFitVisibility();
  const garmentConflicts=sanitizeGarmentLayers(preferred);
  const conflicts=resolveAccessoryConflicts(preferred);
  const currentTop=TOGGLE_NODES.find(name=>GARMENT_SLOT(name)==='top'&&getNode(name)?.visible)||'';
  const headwear=ACCESSORY_STYLES.find(style=>style.slot==='hat'&&getNode(style.id)?.visible)?.id||'';
  const fitted=applyRiggedAccessoryFit({
    getNode,fit:activeBodyFit,topName:currentTop,headwearName:headwear,
    hairName:HAIR_NODES.find(name=>getNode(name)?.visible)||''
  });
  const mask=applyHideMasks();
  if(lastAccessoryFit!==activeBodyFit){
    // A different body silhouette needs different thumbnail framing/fit.
    thumbnailCache.clear();
    thumbnailToken++;
    lastAccessoryFit=activeBodyFit;
  }
  return {incompatible,garmentConflicts,conflicts,mask,fitted};
}

function selectedParts(){
  return TRACKED_PART_NODES.filter(name=>getNode(name)?.visible);
}

function updateWardrobeNavigation(){
  const stage=$('studio');
  if(stage)stage.dataset.bodyFit=activeBodyFit;
  const activeLabel=activeBodyFit==='male'?'남성형':'여성형';
  const workspace=$('fitWorkspaceLabel');
  if(workspace)workspace.textContent=activeLabel+' 전용 제작실';
  const hint=$('fitWorkspaceHelp');
  if(hint)hint.textContent=activeLabel+' 전용 헤어·의상만 표시합니다. 공용 신발·액세서리는 별도로 표시하며 다른 체형의 메시를 착용하거나 내보낼 수 없습니다.';
  document.querySelectorAll('[data-chibi-preset]').forEach(button=>{
    const valid=PRESET_FIT[button.dataset.chibiPreset]===activeBodyFit;
    button.hidden=!valid;
    button.disabled=!valid||!loaded;
    button.setAttribute('aria-hidden',String(!valid));
  });
  document.querySelectorAll('[data-body-fit]').forEach(button=>{
    button.classList.toggle('active',button.dataset.bodyFit===activeBodyFit);
    button.setAttribute('aria-pressed',String(button.dataset.bodyFit===activeBodyFit));
  });
  document.querySelectorAll('[data-wardrobe-category]').forEach(button=>{
    const selected=button.dataset.wardrobeCategory===activeWardrobeCategory;
    button.classList.toggle('active',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  const title=$('wardrobeCurrentGroup');
  if(title)title.textContent=(activeBodyFit==='male'?'남자형':'여자형')+' · '+WARDROBE_CATEGORY_LABELS[activeWardrobeCategory];
}

function compatiblePart(name){
  return PART_FIT(name)==='shared'||PART_FIT(name)===activeBodyFit;
}

function syncHairOptions(){
  const select=$('chibiHair');
  const selected=HAIR_NODES.find(name=>getNode(name)?.visible&&compatiblePart(name))||'';
  const names=activeBodyFit==='male'?MALE_HAIR_STYLES:FEMALE_HAIR_STYLES;
  select.innerHTML=(accountStudio?'':'<option value="">없음</option>')+names.map(name=>
    '<option value="'+name+'">'+PART_LABELS[name]+'</option>'
  ).join('');
  select.value=selected;
}

function renderPartChecks(){
  const host=$('wardrobeParts');
  const names=TOGGLE_NODES.filter(name=>
    compatiblePart(name)&&PART_GROUP(name)===activeWardrobeCategory&&
    (!accountStudio||Object.values(CHIBI_ACCOUNT_CATALOG[activeBodyFit])
      .some(ids=>ids.includes(name)))
  );
  const showTiles=(accountStudio&&!accountPreview)||activeWardrobeCategory==='shoes'||activeWardrobeCategory==='accessory';
  const descriptions={hat:'모자·헤드폰',face:'안경·마스크',bag:'가방',neck:'목도리',wrist:'시계'};
  let currentSlot='';
  host.classList.toggle('with-thumbnails',showTiles);
  const owned=names.filter(name=>PART_FIT(name)===activeBodyFit);
  const shared=names.filter(name=>PART_FIT(name)==='shared');
  const renderSection=(parts,fit)=>{
    currentSlot='';
    const title=fit==='shared'?'공용 파츠':(activeBodyFit==='male'?'남성형':'여성형')+' 전용 파츠';
    return '<h4 class="part-fit-heading" data-part-fit="'+fit+'">'+title+'</h4>'+parts.map(name=>{
    const exists=!!getNode(name);
    const fit=PART_FIT(name)==='shared'?' · 공용':'';
    const slot=ACCESSORY_SLOT(name);
    const heading=showTiles&&slot&&slot!==currentSlot&&activeWardrobeCategory==='accessory'
      ?'<h4 class="part-slot-heading">'+(descriptions[slot]||'기타 액세서리')+'</h4>':'';
    if(slot)currentSlot=slot;
    if(showTiles){
      return heading+'<label class="part-tile"><input type="checkbox" data-chibi-part="'+name+'" '+(exists?'':'disabled')+'>'+
        '<span class="part-preview"><canvas width="112" height="112" data-part-thumb="'+name+'" aria-hidden="true"></canvas></span>'+
        '<span class="part-name">'+(PART_LABELS[name]||name)+fit+'</span></label>';
    }
    return '<label class="part-check"><input type="checkbox" data-chibi-part="'+name+'" '+(exists?'':'disabled')+'> '+(PART_LABELS[name]||name)+fit+'</label>';
    }).join('');
  };
  host.innerHTML=[
    ...(owned.length?[renderSection(owned,activeBodyFit)]:[]),
    ...(shared.length?[renderSection(shared,'shared')]:[])
  ].join('')||'<p class="part-empty">이 체형에 맞는 파츠가 아직 없습니다.</p>';
  updateWardrobeNavigation();
  syncHairOptions();
  refreshPartChecks();
  if(showTiles)queueAccessoryThumbnails();
}


// The same Three.js renderer creates tiny real 3D previews. A render target,
// rather than a second WebGL context, keeps iPad memory use bounded.
function paintAccessoryThumbnail(name,canvas){
  const node=getNode(name);
  if(!node||!renderer||!scene||!sourceScene)return;
  const meta=ACCESSORY_STYLE_MAP.get(name);
  const slot=meta?.slot||ACCESSORY_SLOT(name)||PART_GROUP(name);
  if(!thumbnailTarget)thumbnailTarget=new THREE.WebGLRenderTarget(112,112,{
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true
  });
  const visibility=[],priorTarget=renderer.getRenderTarget();
  scene.traverse(object=>visibility.push([object,object.visible]));
  const previousBackground=scene.background;
  scene.traverse(object=>{
    if(object.isMesh)object.visible=false;
  });
  let ancestor=node;
  while(ancestor&&ancestor!==scene){
    ancestor.visible=true;ancestor=ancestor.parent;
  }
  node.traverse(object=>{if(object.isMesh)object.visible=true});
  scene.children.forEach(object=>{
    if(object===avatarRoot||object.isLight)return;
    object.visible=false;
  });
  try{
    const focus={
      shoes:[0,.105,.06,.71,'front'],
      hat:[0,1.91,0,.86,'front'],
      face:[0,1.72,.19,.57,'front'],
      bag:[0,.99,-.22,.84,'back'],
      wrist:[.365,.785,.015,.35,'front'],
      neck:[0,1.13,0,.40,'front'],
      hair:[0,1.81,0,.86,'front'],
      top:[0,.96,0,.85,'front'],
      bottom:[0,.46,0,.78,'front']
    }[slot]||[0,1.0,0,.86,'front'];
    const [x,y,z,dist,view]=focus;
    // The original GLB is scaled and ground-centered by normalizeAvatar().
    // Thumbnail coordinates are in source bind-pose space, so convert both
    // the focal point and camera distance to current WORLD units.
    sourceScene.updateWorldMatrix(true,false);
    const focusWorld=sourceScene.localToWorld(new THREE.Vector3(x,y,z));
    const sourceScale=sourceScene.getWorldScale(new THREE.Vector3());
    const radius=dist*Math.max(Math.abs(sourceScale.x),.01);
    const previewCam=new THREE.PerspectiveCamera(39,1,.01,30);
    previewCam.position.set(
      focusWorld.x+radius*.24,
      focusWorld.y+radius*.19,
      focusWorld.z+(view==='back'?-radius:radius)
    );
    previewCam.lookAt(focusWorld);
    scene.background=new THREE.Color('#edf2f8');
    renderer.setRenderTarget(thumbnailTarget);
    renderer.clear();
    renderer.render(scene,previewCam);
    const pixels=new Uint8Array(112*112*4);
    renderer.readRenderTargetPixels(thumbnailTarget,0,0,112,112,pixels);
    const flipped=new Uint8ClampedArray(pixels.length);
    for(let y=0;y<112;y++){
      flipped.set(pixels.subarray(y*112*4,(y+1)*112*4),(111-y)*112*4);
    }
    const ctx=canvas.getContext('2d');
    if(ctx)ctx.putImageData(new ImageData(flipped,112,112),0,0);
    thumbnailCache.set(name,ctx?canvas.toDataURL('image/webp',.79):null);
  }finally{
    visibility.forEach(([object,visible])=>{object.visible=visible});
    scene.background=previousBackground;
    renderer.setRenderTarget(priorTarget);
  }
}
function queueAccessoryThumbnails(){
  const generation=++thumbnailToken;
  const targets=[...document.querySelectorAll('[data-part-thumb]')];
  let index=0;
  const next=()=>{
    if(generation!==thumbnailToken)return;
    // Draw only two previews per frame; cache them for category switches.
    for(let n=0;n<2&&index<targets.length;n++){
      const canvas=targets[index++],name=canvas.dataset.partThumb;
      const cached=thumbnailCache.get(name);
      if(cached){
        const img=new Image();
        img.onload=()=>{
          if(generation!==thumbnailToken||!canvas.isConnected)return;
          canvas.getContext('2d')?.drawImage(img,0,0,112,112);
        };
        img.src=cached;
      }else try{paintAccessoryThumbnail(name,canvas)}
      catch(error){console.warn('Chibi part thumbnail unavailable',name,error);}
    }
    if(index<targets.length)requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}

function refreshPartChecks(){
  document.querySelectorAll('[data-chibi-part]').forEach(input=>{
    const object=getNode(input.dataset.chibiPart);
    input.checked=!!object?.visible;
    input.disabled=!object||!loaded||!compatiblePart(input.dataset.chibiPart)||
      (accountPreview&&!localVisualAudit);
    input.closest('.part-tile')?.classList.toggle('selected',input.checked);
  });
}

// Student/teacher account avatars always retain a complete school-safe outfit.
// This is deliberately separate from the unrestricted administrator GLB studio.
function enforceAccountOutfit(){
  if(!accountStudio||!loaded)return;
  // The original male base set carries a legacy 'shoe' mesh. Never stack it
  // under the account footwear: a single complete pair must remain visible.
  setNodeVisible('shoe',false);
  const catalog=CHIBI_ACCOUNT_CATALOG[activeBodyFit];
  const defaults=CHIBI_ACCOUNT_DEFAULTS[activeBodyFit];
  for(const slot of ACCOUNT_REQUIRED){
    const valid=catalog[slot];
    if(!valid.some(id=>getNode(id)?.visible)){
      setNodeVisible(defaults[slot],true);
    }
  }
}
function accountSnapshot(){
  enforceAccountOutfit();
  const catalog=CHIBI_ACCOUNT_CATALOG[activeBodyFit];
  const parts={};
  for(const slot of [...ACCOUNT_REQUIRED,...ACCOUNT_OPTIONAL]){
    parts[slot]=catalog[slot].find(id=>getNode(id)?.visible)||'';
  }
  return sanitizeChibiAccountAvatar({bodyFit:activeBodyFit,parts});
}
function applyAccountAvatar(value){
  if(!accountStudio||!loaded)return;
  const avatar=sanitizeChibiAccountAvatar(value||{bodyFit:'male'});
  if(avatar.bodyFit!==activeBodyFit)selectBodyFit(avatar.bodyFit);
  applyPreset(avatar.bodyFit==='male'?'male':'base');
  setNodeVisible('shoe',false);
  for(const [slot,id] of Object.entries(avatar.parts)){
    const allowed=CHIBI_ACCOUNT_CATALOG[avatar.bodyFit][slot];
    if(!allowed?.includes(id))continue;
    // Only one mesh per wardrobe slot (never combine underwear-only costumes).
    for(const option of allowed)setNodeVisible(option,option===id);
  }
  applyAccessoryFit();
  enforceAccountOutfit();
  renderPartChecks();
  refreshMetrics();
  setCameraView(accountPreview?'threeQuarter':'front');
}
function saveAccountAvatar(){
  if(!accountStudio||accountPreview||!loaded)return;
  applyAccessoryFit();
  enforceAccountOutfit();
  const avatar=accountSnapshot();
  if(!isChibiAccountClothed(avatar)||fitIntegrityIssues().length){
    setStatus('옷이나 체형이 올바르지 않아 저장할 수 없어요.',true);
    return;
  }
  if(window.parent===window){
    setStatus('키즈케이드 계정 화면에서 3D 꾸미기를 열어 저장해 주세요.',true);
    return;
  }
  window.parent.postMessage({type:'kidscade:account-chibi-save',avatar},location.origin);
  setStatus('계정에 저장하고 있어요…');

}

function applyHair(name){
  if(accountStudio&&!name)name=CHIBI_ACCOUNT_DEFAULTS[activeBodyFit].hair;
  if(name&&(!HAIR_NODES.includes(name)||!compatiblePart(name)))return;
  HAIR_NODES.forEach(hair=>setNodeVisible(hair,false));
  if(name)setNodeVisible(name,true);
  $('chibiHair').value=name||'';
  applyAccessoryFit();
  refreshPartChecks();
  refreshMetrics();
}

function selectBodyFit(fit){
  if(fit!=='male'&&fit!=='female')return;
  // Explicit switch: only this operation changes the active body-fit.
  // Switching clears the old fit's outfit/face/hair before the new preset.
  const previousClip=activeClip;
  activeBodyFit=fit;
  activateRigScene(fit);
  applyPreset(fit==='male'?'male':'base');
  // Materials belong to mesh instances; reapply the chosen mode after changing rigs.
  applyMaterialMode($('chibiUnlit').checked);
  populateBoneList();
  if(previousClip)playClip(previousClip);
  if(fit==='female'&&!HAIR_NODES.some(name=>getNode(name)?.visible))
    applyHair('hairone');
  activeWardrobeCategory='hair';
  if(accountStudio)enforceAccountOutfit();
  renderPartChecks();
}

function applyPreset(name){
  if(!sourceScene||!PRESETS[name])return;
  // A female preset must never silently switch a male character (or vice
  // versa). The body selector is the only supported workspace transition.
  if(PRESET_FIT[name]!==activeBodyFit)return;
  currentPreset=name;
  const wanted=new Set(PRESETS[name]);
  if(name==='male'&&!$('maleBrowPreview').checked)wanted.delete('kidscade_male_brows');
  $('maleBrowPreview').disabled=name!=='male';

  // 여자/남자 베이스는 동시에 켜지지 않는다.
  BASE_VARIANT_NODES.forEach(node=>setNodeVisible(node,false));
  BASE_VARIANT_NODES.forEach(node=>{
    if(wanted.has(node))setNodeVisible(node,true);
  });

  // 헤어도 항상 한 종류만 보이게 한다.
  HAIR_NODES.forEach(node=>setNodeVisible(node,false));
  TOGGLE_NODES.filter(node=>!HAIR_NODES.includes(node)).forEach(node=>{
    setNodeVisible(node,wanted.has(node));
  });

  const hair=HAIR_NODES.find(node=>wanted.has(node))||'';
  if(hair)setNodeVisible(hair,true);
  $('chibiHair').value=hair;
  document.querySelectorAll('[data-chibi-preset]').forEach(button=>{
    button.classList.toggle('active',button.dataset.chibiPreset===name);
  });
  applyAccessoryFit();
  if(accountStudio)enforceAccountOutfit();
  renderPartChecks();
  refreshMetrics();
  // 프리셋 전환 중 WALK를 재생하고 있었다면 현재 몸체에 맞는 클립으로 전환한다.
  syncActiveWalkStyle();
}


function makeSolidMaterial(color,name){
  const material=new THREE.MeshStandardMaterial({
    color:new THREE.Color(color),
    roughness:.92,
    metalness:0
  });
  material.name=name;
  return material;
}

function normalizeRuntimeBoneName(name){
  const raw=String(name||'');
  const sanitized=THREE.PropertyBinding?.sanitizeNodeName
    ?THREE.PropertyBinding.sanitizeNodeName(raw)
    :raw.split('.').join('').split(':').join('').split('/').join('').split('[').join('').split(']').join('').split(' ').join('_');
  return sanitized.toLowerCase();
}

function resolveBoneIndex(skeleton,boneName){
  const wanted=normalizeRuntimeBoneName(boneName);
  return skeleton.bones.findIndex(bone=>
    bone.name===boneName || normalizeRuntimeBoneName(bone.name)===wanted
  );
}

function addRigidSkinAttributes(geometry,skeleton,boneName){
  const boneIndex=resolveBoneIndex(skeleton,boneName);
  if(boneIndex<0){
    const spineNames=skeleton.bones
      .map(bone=>bone.name)
      .filter(name=>/spine/i.test(name))
      .join(', ');
    throw new Error('후드티용 본을 찾지 못했습니다: '+boneName+' · 사용 가능한 spine: '+spineNames);
  }
  const count=geometry.getAttribute('position').count;
  const indices=new Uint16Array(count*4);
  const weights=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    indices[i*4]=boneIndex;
    weights[i*4]=1;
  }
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
}

function makeRigidSkinnedPiece(template,geometry,boneName,material,name){
  addRigidSkinAttributes(geometry,template.skeleton,boneName);
  const mesh=new THREE.SkinnedMesh(geometry,material);
  mesh.name=name;
  mesh.bindMode=template.bindMode;
  mesh.bind(template.skeleton,template.bindMatrix);
  mesh.position.copy(template.position);
  mesh.quaternion.copy(template.quaternion);
  mesh.scale.copy(template.scale);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  return mesh;
}

function resolveFirstBoneName(skeleton,candidates){
  for(const name of candidates){
    if(resolveBoneIndex(skeleton,name)>=0)return name;
  }
  throw new Error('후드티용 본 후보를 찾지 못했습니다: '+candidates.join(', '));
}

function makeTubeGeometry(points,radius=.0022,tubularSegments=12){
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal',.55);
  const geometry=new THREE.TubeGeometry(curve,tubularSegments,radius,5,false);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function makeBoundSeam(template,points,boneName,material,name,radius=.0022){
  return makeRigidSkinnedPiece(
    template,
    makeTubeGeometry(points,radius,12),
    boneName,
    material,
    name
  );
}

function makeSleeveGeometry(start,end,shoulderRadius=.078,cuffRadius=.062){
  const direction=end.clone().sub(start);
  const length=direction.length();
  const geometry=new THREE.CylinderGeometry(cuffRadius,shoulderRadius,length,12,2,false);
  const midpoint=start.clone().add(end).multiplyScalar(.5);
  const quaternion=new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0,1,0),
    direction.clone().normalize()
  );
  const matrix=new THREE.Matrix4().compose(
    midpoint,
    quaternion,
    new THREE.Vector3(1,1,1)
  );
  geometry.applyMatrix4(matrix);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createKidscadeBlueHoodie(){
  if(getNode('kidscade_hoodie_blue'))return getNode('kidscade_hoodie_blue');

  const shirt=getNode('shirt');
  if(!shirt?.isSkinnedMesh)throw new Error('후드티 베이스가 될 shirt SkinnedMesh를 찾지 못했습니다.');

  const group=new THREE.Group();
  group.name='kidscade_hoodie_blue';
  group.userData={
    type:'kidscade-custom-garment',
    label:'파란 후드티',
    base:'shirt',
    author:'Kidscade',
    createdFromCc0:true
  };

  const bodyGeometry=shirt.geometry.clone();
  const pos=bodyGeometry.getAttribute('position');
  const centerY=.98;
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);

    // 몸통은 허리가 들어가지 않는 박시한 후드티 실루엣으로 만든다.
    const torsoVertex=Math.abs(x)<.225;
    if(torsoVertex&&y<1.02){
      const lower=Math.max(0,Math.min(1,(1.02-y)/.28));
      x*=1.10+lower*.08;
    }else{
      x*=1.075;
    }

    y=centerY+(y-centerY)*1.025;
    if(torsoVertex&&y<.84)y-=.018;
    z=z*1.105+(z>0?.008:-.006);

    // 목은 과하게 조이지 않고 살짝만 정돈한다. 실제 마감은 아래의 얇은 시보리가 담당한다.
    if(torsoVertex&&y>1.075){
      const t=Math.min(1,(y-1.075)/.13);
      x*=1-t*.035;
      z+=t*.006;
    }

    pos.setXYZ(i,x,y,z);
  }
  pos.needsUpdate=true;
  bodyGeometry.computeVertexNormals();
  bodyGeometry.computeBoundingBox();
  bodyGeometry.computeBoundingSphere();

  const blue=makeSolidMaterial('#4f7df3','Kidscade Hoodie Blue');
  const darkBlue=makeSolidMaterial('#3b63cc','Kidscade Hoodie Detail');
  const seamBlue=makeSolidMaterial('#6687e6','Kidscade Hoodie Stitch');
  const white=makeSolidMaterial('#f8fafc','Kidscade Hoodie String');

  const body=new THREE.SkinnedMesh(bodyGeometry,blue);
  body.name='kidscade_hoodie_blue_body';
  body.bindMode=shirt.bindMode;
  body.bind(shirt.skeleton,shirt.bindMatrix);
  body.position.copy(shirt.position);
  body.quaternion.copy(shirt.quaternion);
  body.scale.copy(shirt.scale);
  body.castShadow=true;
  body.receiveShadow=true;
  body.frustumCulled=false;
  group.add(body);

  const upperSpineBone=resolveFirstBoneName(shirt.skeleton,[
    'DEF-spine.003','DEF-spine.002','DEF-spine.001','spine','Spine'
  ]);
  const lowerSpineBone=resolveFirstBoneName(shirt.skeleton,[
    'DEF-spine.001','DEF-spine.002','spine','Spine'
  ]);
  const upperArmLBone=resolveFirstBoneName(shirt.skeleton,[
    'DEF-upper_arm.L','DEF-upper_arm.L.001','upper_arm.L','UpperArm_L'
  ]);
  const upperArmRBone=resolveFirstBoneName(shirt.skeleton,[
    'DEF-upper_arm.R','DEF-upper_arm.R.001','upper_arm.R','UpperArm_R'
  ]);

  // 실제 소매 덩어리: 어깨에서 팔꿈치 위까지 넉넉하게 떨어지는 반소매.
  const sleeveL=makeSleeveGeometry(
    new THREE.Vector3(.145,1.105,-.004),
    new THREE.Vector3(.265,1.018,-.038),
    .076,.060
  );
  const sleeveR=makeSleeveGeometry(
    new THREE.Vector3(-.145,1.105,-.004),
    new THREE.Vector3(-.265,1.018,-.038),
    .076,.060
  );
  group.add(makeRigidSkinnedPiece(
    shirt,sleeveL,upperArmLBone,blue,'kidscade_hoodie_blue_sleeve_L'
  ));
  group.add(makeRigidSkinnedPiece(
    shirt,sleeveR,upperArmRBone,blue,'kidscade_hoodie_blue_sleeve_R'
  ));

  // 뒤쪽에서 실제로 보이는 후드 볼륨.
  const hoodBackGeometry=new THREE.SphereGeometry(.195,16,10,0,Math.PI*2,0,Math.PI*.72);
  hoodBackGeometry.scale(1.04,.78,.58);
  hoodBackGeometry.translate(0,1.205,-.145);
  hoodBackGeometry.computeVertexNormals();
  hoodBackGeometry.computeBoundingBox();
  hoodBackGeometry.computeBoundingSphere();
  group.add(makeRigidSkinnedPiece(
    shirt,hoodBackGeometry,upperSpineBone,blue,'kidscade_hoodie_blue_hood_back'
  ));

  // 목 둘레는 셔츠 깃처럼 튀지 않는 얇은 둥근 시보리만 남긴다.
  const collarGeometry=new THREE.TorusGeometry(.087,.008,8,24);
  collarGeometry.rotateX(Math.PI/2);
  collarGeometry.scale(1.05,.72,1);
  collarGeometry.translate(0,1.116,.035);
  collarGeometry.computeVertexNormals();
  collarGeometry.computeBoundingBox();
  collarGeometry.computeBoundingSphere();
  group.add(makeRigidSkinnedPiece(
    shirt,collarGeometry,upperSpineBone,darkBlue,'kidscade_hoodie_blue_collar'
  ));

  // 몸통/소매 경계 재봉선은 본체보다 아주 조금만 밝고 얇게.
  group.add(makeBoundSeam(
    shirt,
    [
      new THREE.Vector3(-.050,1.102,.111),
      new THREE.Vector3(-.110,1.086,.109),
      new THREE.Vector3(-.165,1.047,.103),
      new THREE.Vector3(-.205,.995,.096)
    ],
    upperSpineBone,seamBlue,'kidscade_hoodie_blue_seam_left',.0018
  ));
  group.add(makeBoundSeam(
    shirt,
    [
      new THREE.Vector3(.050,1.102,.111),
      new THREE.Vector3(.110,1.086,.109),
      new THREE.Vector3(.165,1.047,.103),
      new THREE.Vector3(.205,.995,.096)
    ],
    upperSpineBone,seamBlue,'kidscade_hoodie_blue_seam_right',.0018
  ));

  // 몸통에 밀착되는 얇은 곡면형 캥거루 포켓
  const pocketShape=new THREE.Shape();
  pocketShape.moveTo(-.135,.040);
  pocketShape.lineTo(-.095,.090);
  pocketShape.quadraticCurveTo(0,.118,.095,.090);
  pocketShape.lineTo(.135,.040);
  pocketShape.lineTo(.108,-.055);
  pocketShape.quadraticCurveTo(0,-.092,-.108,-.055);
  pocketShape.closePath();

  const pocketGeometry=new THREE.ExtrudeGeometry(pocketShape,{
    depth:.012,
    bevelEnabled:true,
    bevelThickness:.004,
    bevelSize:.004,
    bevelSegments:2,
    curveSegments:10,
    steps:1
  });
  pocketGeometry.translate(0,0,-.006);
  pocketGeometry.scale(1,.94,1);
  pocketGeometry.translate(0,.855,.151);
  pocketGeometry.computeVertexNormals();
  pocketGeometry.computeBoundingBox();
  pocketGeometry.computeBoundingSphere();

  group.add(makeRigidSkinnedPiece(
    shirt,pocketGeometry,'DEF-spine.001',blue,'kidscade_hoodie_blue_pocket'
  ));

  // 포켓은 양쪽 손이 들어가는 사선 입구와 아래 외곽 봉제선으로 읽히게 한다.
  group.add(makeBoundSeam(
    shirt,
    [
      new THREE.Vector3(-.118,.902,.159),
      new THREE.Vector3(-.080,.929,.161),
      new THREE.Vector3(-.034,.944,.162)
    ],
    lowerSpineBone,seamBlue,'kidscade_hoodie_blue_pocket_opening_L',.0016
  ));
  group.add(makeBoundSeam(
    shirt,
    [
      new THREE.Vector3(.118,.902,.159),
      new THREE.Vector3(.080,.929,.161),
      new THREE.Vector3(.034,.944,.162)
    ],
    lowerSpineBone,seamBlue,'kidscade_hoodie_blue_pocket_opening_R',.0016
  ));
  group.add(makeBoundSeam(
    shirt,
    [
      new THREE.Vector3(-.108,.846,.157),
      new THREE.Vector3(-.086,.802,.155),
      new THREE.Vector3(0,.784,.154),
      new THREE.Vector3(.086,.802,.155),
      new THREE.Vector3(.108,.846,.157)
    ],
    lowerSpineBone,seamBlue,'kidscade_hoodie_blue_pocket_bottom_seam',.0015
  ));

  for(const x of [-.055,.055]){
    const stringGeometry=new THREE.CylinderGeometry(.006,.006,.16,8,1,false);
    stringGeometry.translate(x,1.135,.188);
    group.add(makeRigidSkinnedPiece(
      shirt,stringGeometry,'DEF-spine.003',white,'kidscade_hoodie_string_'+(x<0?'L':'R')
    ));

    const tipGeometry=new THREE.SphereGeometry(.010,8,6);
    tipGeometry.translate(x,1.055,.188);
    group.add(makeRigidSkinnedPiece(
      shirt,tipGeometry,'DEF-spine.003',white,'kidscade_hoodie_tip_'+(x<0?'L':'R')
    ));
  }

  shirt.parent.add(group);
  group.visible=false;
  return group;
}


function cloneSkinnedMeshWithGeometry(template,geometry,material,name){
  const mesh=new THREE.SkinnedMesh(geometry,material);
  mesh.name=name;
  mesh.bindMode=template.bindMode;
  mesh.bind(template.skeleton,template.bindMatrix);
  mesh.position.copy(template.position);
  mesh.quaternion.copy(template.quaternion);
  mesh.scale.copy(template.scale);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  return mesh;
}

/**
 * Chibi hairone 메시를 재사용한 남자 기본 숏컷.
 * 원본의 정점 연결/UV/가중치/재질은 그대로 두고, 하단 보브컷만 연속적으로 들어 올린다.
 * geometry 좌표계의 실제 경계를 기준으로 변형하여 캐릭터 스케일과 무관하게 적용한다.
 */
function createKidscadeMaleHairShort(){
  if(getNode('kidscade_male_hair_short'))return getNode('kidscade_male_hair_short');

  const source=getNode('hairone');
  if(!source?.isSkinnedMesh){
    throw new Error('남자 숏컷의 원본 hairone SkinnedMesh를 찾지 못했습니다.');
  }

  const geometry=source.geometry.clone();
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  const size=bounds.getSize(new THREE.Vector3());
  if(size.y<=.00001||size.x<=.00001||size.z<=.00001){
    geometry.dispose();
    throw new Error('hairone 메시의 크기가 유효하지 않습니다.');
  }

  const centerX=(bounds.min.x+bounds.max.x)*.5;
  const centerZ=(bounds.min.z+bounds.max.z)*.5;
  const cutoff=bounds.min.y+size.y*.60;
  const lowerRange=cutoff-bounds.min.y;
  const positions=geometry.getAttribute('position');
  const smooth=(a,b,v)=>{
    const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };

  for(let i=0;i<positions.count;i++){
    const ox=positions.getX(i);
    const oy=positions.getY(i);
    const oz=positions.getZ(i);
    const lower=THREE.MathUtils.clamp((cutoff-oy)/lowerRange,0,1);
    const taper=lower*lower*(3-2*lower);
    const side=THREE.MathUtils.clamp(Math.abs(ox-centerX)/(size.x*.5),0,1);
    const temple=smooth(.43,.83,side)*smooth(.08,.60,lower);
    // The former bob-cut taper collapsed the temple and moved it upwards.
    // Preserve a continuous side panel above the ear, but keep the very
    // bottom of the original long bob raised into a short haircut.
    const templeBridge=smooth(.43,.72,side)*smooth(.12,.52,lower)*
      (1-smooth(.84,1,lower));
    const sideburn=smooth(.52,.82,side)*smooth(.46,.88,lower);
    // The remaining temple bridge must climb towards the fringe at the
    // front; a flat lower edge looked like a rectangular sideburn plate.
    const templeFringeBlend=templeBridge*
      smooth(.05,.36,(oz-centerZ)/size.z);

    // Raise the long nape while forming a sloped, cropped side-hair line.
    const y=oy+(cutoff-oy)*.58*taper+size.y*(.045*temple-.035*templeBridge-.010*sideburn+
      .135*templeFringeBlend);
    const x=centerX+(ox-centerX)*
      (1-.18*taper-.075*temple+.095*templeBridge);
    const z=centerZ+(oz-centerZ)*
      (1-.10*taper-.055*temple+.045*templeBridge)+size.z*.018*templeBridge;
    positions.setXYZ(i,x,y,z);
  }
  // Previous pruning also deleted the temple/sideburn triangles; it literally
  // made a hole between fringe and back hair during WALK/RUN head turns.
  // Trim only frontal face-covering triangles while preserving the full
  // original triangle connectivity in the outer temple strips.
  // Original UV, skinIndex/skinWeight and source skeleton are untouched.
  const eyes=getNode('eyes');
  if(!eyes?.isSkinnedMesh){
    geometry.dispose();
    throw new Error('남자 숏컷 충돌 검사에 필요한 eyes SkinnedMesh를 찾지 못했습니다.');
  }
  eyes.geometry.computeBoundingBox();
  const eyeClearanceY=eyes.geometry.boundingBox.max.y+.02;
  const backOfFaceZ=centerZ-.045;
  const originalIndex=geometry.getIndex();
  if(!originalIndex){
    geometry.dispose();
    throw new Error('남자 숏컷의 hairone 메시에는 삼각형 인덱스가 필요합니다.');
  }
  const kept=[];
  const originalPositions=source.geometry.getAttribute('position');
  let preservedTempleTriangles=0,removedFaceTriangles=0;
  for(let j=0;j<originalIndex.count;j+=3){
    const a=originalIndex.getX(j),b=originalIndex.getX(j+1),c=originalIndex.getX(j+2);
    const lowest=Math.min(positions.getY(a),positions.getY(b),positions.getY(c));
    const foremost=Math.max(positions.getZ(a),positions.getZ(b),positions.getZ(c));
    // Use the triangle's original side location, not its already compressed
    // location: the latter is why side polygons were falsely classified as
    // frontal eye-covering pieces after squashing the bob.
    const center=(originalPositions.getX(a)+originalPositions.getX(b)+originalPositions.getX(c))/3;
    const rear=(originalPositions.getZ(a)+originalPositions.getZ(b)+originalPositions.getZ(c))/3;
    const lateral=Math.abs(center-centerX)/(size.x*.5);
    // Reconnect the rear temple just above the ear, not the forward dangling
    // bob panels: those covered the eye when all outer triangles were restored.
    const outerTemple=lateral>=.49&&lowest>=eyeClearanceY-.135&&
      rear<=centerZ+size.z*.12;
    const faceOverhang=lowest<eyeClearanceY&&foremost>backOfFaceZ;
    if(!faceOverhang||outerTemple){
      kept.push(a,b,c);
      if(faceOverhang&&outerTemple)preservedTempleTriangles++;
    }else removedFaceTriangles++;
  }
  if(kept.length<originalIndex.count*.40){
    geometry.dispose();
    throw new Error('남자 숏컷의 눈가 영역 제거 범위가 너무 큽니다.');
  }
  geometry.setIndex(kept);
  positions.needsUpdate=true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // 새 스켈레톤이나 원통·구·원뿔을 만들지 않는다. hairone 원본 weights를 공유한다.
  const hair=cloneSkinnedMeshWithGeometry(
    source,
    geometry,
    Array.isArray(source.material)?source.material.slice():source.material,
    'kidscade_male_hair_short'
  );
  hair.userData={
    ...source.userData,
    type:'kidscade-male-short-hair',
    generatedFrom:'hairone',
    geometryPolicy:'retains-source-uv-indices-and-skin-weights',
    sourceHeight:size.y,
    shapedHeight:geometry.boundingBox.max.y-geometry.boundingBox.min.y,
    eyeClearanceY,
    removedEyeLevelTriangles:removedFaceTriangles,
    preservedTempleTriangles,
    sideHairPolicy:'v7 rear temple with fringe-sloped edge: retain short rear polygon strip without a squared-off front plate',
    eyeClearancePolicy:'trim central/front eye-level faces only; retain original outer temple and rear nape'
  };

  source.parent.add(hair);
  hair.visible=false;
  return hair;
}


/** Eight selectable hairstyles per body fit: original art plus rig-compatible
 * silhouette variants. Variations are derived from the source meshes, not
 * independently modeled assets; every variant preserves UV and skin weights.
 */
const HAIR_STYLE_PARAMETERS={
  kidscade_male_hair_crop:{crown:-.045,side:-.14,front:.07,part:0,wave:0,templeFill:.10},
  kidscade_male_hair_sidepart:{crown:.04,side:-.03,front:.02,part:.12,wave:0,templeFill:.08},
  kidscade_male_hair_textured:{crown:.075,side:-.03,front:.035,part:0,wave:.055,templeFill:.09},
  kidscade_male_hair_fringe:{crown:.01,side:-.06,front:-.08,part:0,wave:0,templeFill:.11},
  kidscade_male_hair_undercut:{crown:.06,side:-.28,front:.10,part:.03,wave:0,templeFill:.05},
  kidscade_male_hair_round:{crown:.06,side:.075,front:0,part:0,wave:.01,templeFill:.12},
  kidscade_male_hair_swept:{crown:.035,side:-.01,front:.05,part:.20,wave:0,templeFill:.09},
  chibi_female_hair_bob:{crown:.03,side:.035,front:-.015,part:0,wave:.015},
  chibi_female_hair_layered:{crown:.06,side:-.08,front:.03,part:-.055,wave:.03},
  kidscade_male_hair_spiky:{crown:.16,side:-.13,front:.08,part:.03,wave:.14,templeFill:.08},
  kidscade_male_hair_wave:{crown:.07,side:.02,front:-.055,part:-.04,wave:.095,templeFill:.11},
  kidscade_male_hair_mullet:{crown:.07,side:.16,front:-.012,part:.01,wave:.035,templeFill:.10},
  kidscade_male_hair_comma:{crown:.05,side:-.11,front:-.085,part:.25,wave:.04,templeFill:.12},
  chibi_female_hair_curl:{crown:.10,side:.14,front:-.06,part:0,wave:.11},
  chibi_female_hair_hime:{crown:.04,side:.12,front:-.115,part:0,wave:0},
  chibi_female_hair_pixie:{crown:-.025,side:-.015,front:.040,part:.025,wave:.012},
  chibi_female_hair_twintail:{crown:.035,side:-.035,front:.025,part:0,wave:.035}
};
// v6.1: visibly distinct, head-bound geometry; source hair mesh/UV/weights remain intact.
function attachChibiHairDetailMeshes(hair,template,name,bounds,size){
  // The source GLB hair atlas has alpha-cutout strand silhouettes. Reusing
  // it on spheres/cones punched circular holes through ponytails and spikes.
  // Hair volumes need an opaque solid material independent of those UVs.
  const material=new THREE.MeshStandardMaterial({
    color:'#b57b65',roughness:.83,metalness:0,side:THREE.DoubleSide
  });
  // Some GLB exports rename the head bone. Fall back to the original
  // crown vertex's dominant skin influence instead of failing to load hair.
  let head=template.skeleton.bones.find(bone=>/head/i.test(bone.name));
  if(!head){
    const pos=template.geometry.getAttribute('position');
    const indices=template.geometry.getAttribute('skinIndex');
    const weights=template.geometry.getAttribute('skinWeight');
    let crown=0;
    for(let i=1;i<pos.count;i++)if(pos.getY(i)>pos.getY(crown))crown=i;
    let major=0;
    for(let k=1;k<4;k++)if(weights.getComponent(crown,k)>weights.getComponent(crown,major))major=k;
    head=template.skeleton.bones[indices.getComponent(crown,major)];
  }
  if(!head)throw new Error('No head skin binding available for hair detail');
  const cx=(bounds.min.x+bounds.max.x)*.5;
  const cz=(bounds.min.z+bounds.max.z)*.5;
  const at=(u,v,w)=>[cx+u*size.x,bounds.min.y+v*size.y,cz+w*size.z];
  const ball=(id,[x,y,z],sx,sy,sz,tailTaper=false)=>{
    const g=new THREE.SphereGeometry(1,14,10);
    if(tailTaper){
      const p=g.getAttribute('position');
      for(let i=0;i<p.count;i++){
        // Lower hair tips should narrow like a real lock, not end as a
        // detached oval patch at the side of the original bob.
        const t=THREE.MathUtils.clamp((p.getY(i)+1)*.5,0,1);
        const radius=.30+.70*t;
        p.setX(i,p.getX(i)*radius);
        p.setZ(i,p.getZ(i)*radius);
      }
      p.needsUpdate=true;
    }
    g.scale(sx*size.x,sy*size.y,sz*size.z);
    g.translate(x,y,z);
    const piece=makeRigidSkinnedPiece(template,g,head.name,material,name+'_'+id);
    // Both hair and details share the same skeleton. Children follow their
    // parent visibility, so hidden hairstyles cannot leak orphan ornaments.
    piece.position.set(0,0,0);
    piece.quaternion.identity();
    piece.scale.set(1,1,1);
    piece.userData={part:'rigged-hair-volume',hairStyle:name,headBone:head.name};
    hair.add(piece);
  };
  if(name==='chibi_female_hair_twintail'){
    // No separate oval volumes: two low rear hair locks are sculpted from
    // the shared source-skinned geometry in createKidscadeHairCollection().
    // Detachable sphere details were conspicuous side discs in Chrome.
    }else if(name==='chibi_female_hair_curl'){
    for(const sign of [-1,1]){
      for(let row=0;row<3;row++){
        const v=.34+row*.16;
        ball('curl_'+sign+'_'+row,at(sign*(.45+(.025*(row%2))),v,.095),
          .076,.073,.093);
      }
    }
  }else if(name==='chibi_female_hair_hime'){
    for(const sign of [-1,1]){
      ball('himeSide_'+sign,at(sign*.32,.385,.13),.047,.155,.058);
    }
  }else if(name==='kidscade_male_hair_spiky'){
    for(const [j,u] of [-.34,-.16,.04,.21,.35].entries()){
      const [x,y,z]=at(u,.80,.03);
      const cone=new THREE.ConeGeometry(size.x*.113,size.y*(.23+(j%2)*.065),9);
      cone.rotateZ(u*.32);cone.translate(x,y+size.y*.092,z);
      const piece=makeRigidSkinnedPiece(template,cone,head.name,material,name+'_spike_'+j);
      piece.position.set(0,0,0);piece.quaternion.identity();piece.scale.set(1,1,1);
      piece.userData={part:'rigged-hair-spike',hairStyle:name,headBone:head.name};
      hair.add(piece);
    }
  }
}
// The original knight hair is only a narrow temple wisp designed to sit
// below a closed helmet. It must not present as a nearly bald selectable hair.
// Give its public slot a compact, full skinned cut from the original bob while
// retaining the 78-bone binding and keeping the source GLB untouched.
function repairKnightHairForOpenHead(){
  const knight=getNode('hairtailknight'),bob=getNode('hairone');
  if(!knight?.isSkinnedMesh||!bob?.isSkinnedMesh)return;
  if(knight.userData.kidscadeOpenHeadRepair)return;
  const geo=bob.geometry.clone();
  geo.computeBoundingBox();
  const bb=geo.boundingBox,center=bb.getCenter(new THREE.Vector3());
  const h=Math.max(.001,bb.max.y-bb.min.y);
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    const lower=THREE.MathUtils.clamp((bb.max.y-y)/h,0,1);
    pos.setXYZ(i,
      center.x+(pos.getX(i)-center.x)*(1-.095*lower),
      y+.075*h*lower,
      center.z+(pos.getZ(i)-center.z)*(.955-.035*lower));
  }
  pos.needsUpdate=true;
  geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  knight.geometry=geo;
  knight.material=Array.isArray(bob.material)?bob.material.slice():bob.material;
  knight.userData={...knight.userData,kidscadeOpenHeadRepair:'v6.6-full-helmet-safe-hair'};
}
function createKidscadeHairCollection(){
  const maleBase=getNode('kidscade_male_hair_short');
  const femaleBase=getNode('hairone');
  if(!maleBase?.isSkinnedMesh||!femaleBase?.isSkinnedMesh){
    throw new Error('Hair pack requires the source short and hairone SkinnedMesh');
  }
  for(const [name,style] of Object.entries(HAIR_STYLE_PARAMETERS)){
    if(getNode(name))continue;
    const template=name.startsWith('kidscade_male_')?maleBase:femaleBase;
    const geometry=template.geometry.clone();
    geometry.computeBoundingBox();
    const bb=geometry.boundingBox;
    const size=bb.getSize(new THREE.Vector3());
    const center=bb.getCenter(new THREE.Vector3());
    const points=geometry.getAttribute('position');
    const smooth=(a,b,v)=>{
      const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
      return t*t*(3-2*t);
    };
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
      const nx=THREE.MathUtils.clamp((x-center.x)/(size.x*.5),-1,1);
      const ny=THREE.MathUtils.clamp((y-bb.min.y)/size.y,0,1);
      const nz=THREE.MathUtils.clamp((z-center.z)/(size.z*.5),-1,1);
      const crown=smooth(.56,.91,ny);
      const side=Math.abs(nx)*smooth(.08,.55,1-ny);
      const front=smooth(.12,.68,nz)*(1-smooth(.88,1,ny));
      const part=style.part*size.x*crown*(.25+.75*front);
      const wave=style.wave*size.y*Math.sin(nx*10+nz*6)*crown*crown;
      // All derived male cuts must keep the newly bridged temple covered.
      // Undercut compresses the lower side, not the eye-level hairline.
      const temple=smooth(.36,.70,Math.abs(nx))*
        (1-smooth(.79,1,Math.abs(nx)))*
        smooth(.24,.50,ny)*(1-smooth(.78,.95,ny));
      const templeFill=style.templeFill||0;
      const safeSide=style.templeFill===undefined?style.side:Math.max(style.side,-.12);
      const px=x+part+nx*size.x*safeSide*side*.35+
        Math.sign(nx)*size.x*templeFill*temple*.18;
      const pixieLift=name==='chibi_female_hair_pixie'
        ?size.y*.18*(1-smooth(.24,.62,ny)):0;
      // Unlike an attached ball, the mullet nape extends the original
      // source strands continuously at the BACK of the skull.
      const mulletDrop=name==='kidscade_male_hair_mullet'
        ?size.y*.22*(1-smooth(.24,.68,ny))*smooth(.22,.80,-nz):0;
      const py=y+size.y*(style.crown*crown*.4+style.front*front*.26-
        templeFill*temple*.11)+wave+pixieLift-mulletDrop;
      const pz=z+size.z*(style.front*front*.12+style.crown*crown*.025+
        templeFill*temple*.055);
      // v6.6: form two nape locks from the ORIGINAL skinned hair instead of
      // attaching head-bone spheres which rendered as flat round stickers.
      const twin=name==='chibi_female_hair_twintail'
        ?smooth(.1,.67,-nz)*(1-smooth(.28,.69,ny)):0;
      const centerNape=1-smooth(.12,.47,Math.abs(nx));
      const twinTail=1-centerNape;
      points.setXYZ(i,
        px+Math.sign(nx)*size.x*.075*twin*twinTail,
        py+size.y*twin*(.15*centerNape-.11*twinTail),
        pz-size.z*.030*twin*twinTail);
    }
    points.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const hair=cloneSkinnedMeshWithGeometry(
      template,geometry,
      Array.isArray(template.material)?template.material.slice():template.material,
      name
    );
    hair.userData={
      ...template.userData,
      type:'kidscade-hair-style',
      generatedFrom:template.name,
      fit:name.startsWith('kidscade_male_')?'male':'female',
      geometryPolicy:'source-skinned-hair-silhouette-variant',
      styleParameters:{...style},
      templeBridgeVersion:style.templeFill===undefined?null:'v7'
    };
    attachChibiHairDetailMeshes(hair,template,name,bb,size);
    template.parent.add(hair);
    hair.visible=false;
  }
}

function createKidscadeMaleSet(){
  if(getNode('kidscade_male_body'))return getNode('kidscade_male_body');

  const bodySource=getNode('character_low');
  const eyesSource=getNode('eyes');
  const lashesSource=getNode('eyelashes');
  const shirtSource=getNode('shirt');
  const shortsSource=getNode('ninjasuitshort');
  if(
    !bodySource?.isSkinnedMesh||
    !eyesSource?.isSkinnedMesh||
    !lashesSource?.isSkinnedMesh||
    !shirtSource?.isSkinnedMesh||
    !shortsSource?.isSkinnedMesh
  ){
    throw new Error('남자 베이스 제작에 필요한 character_low / eyes / eyelashes / shirt / ninjasuitshort SkinnedMesh를 찾지 못했습니다.');
  }

  const root=bodySource.parent;
  const group=new THREE.Group();
  group.name='kidscade_male_set';
  group.userData={
    type:'kidscade-custom-male-base',
    label:'남자 기본형',
    rig:'source-78-bone',
    author:'Kidscade',
    createdFromCc0:true,
    meshPolicy:'reuse-source-meshes-only'
  };

  // 1) 상체 폭을 키우고 허벅지/종아리 두께를 줄여 소년형 실루엣을 정리한다.
  //    몸통과 다리 각 부위에 부드러운 가중치를 사용해 원래 리깅/관절을 유지한다.
  const smooth=(a,b,v)=>{
    const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  const bodyGeometry=bodySource.geometry.clone();
  const bp=bodyGeometry.getAttribute('position');
  for(let i=0;i<bp.count;i++){
    let x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i);

    const ax=Math.abs(x);

    // 상체를 좌우로 한 단계 넓힌다. 팔 끝과 목에는 영향이 줄어들도록
    // 몸통 중앙과 가슴/어깨 높이에만 연속적인 가중치를 적용한다.
    const upperTorso=smooth(.76,1.02,y)*(1-smooth(1.22,1.40,y));
    const torsoCore=1-smooth(.21,.48,ax);
    x*=1+upperTorso*(.145*torsoCore+.018*(1-torsoCore));
    if(z>0)z*=1-.022*upperTorso*torsoCore;

    // 허리~골반은 갑자기 잘록해지지 않도록 연결부만 아주 약하게 보완한다.
    const waist=smooth(.48,.66,y)*(1-smooth(.82,.98,y));
    x*=1+.012*waist*(1-smooth(.18,.36,ax));

    // 이전 버전은 다리만 가늘게 만들어 반바지 위 엉덩이가 더 넓게 보였다.
    // 허리와 허벅지 연결은 유지하면서 골반의 좌우/후방 돌출부만 줄인다.
    const pelvis=smooth(.43,.55,y)*(1-smooth(.74,.91,y));
    x*=1-.085*pelvis;
    if(z<0)z*=1-.105*pelvis;

    // 다리를 중앙으로 옮기지 않고 각 다리의 중심축을 기준으로만 가늘게 만든다.
    // 발, 손, 무릎/골반 접합부와 머리에는 영향을 주지 않는다.
    const thigh=smooth(.18,.36,y)*(1-smooth(.62,.81,y));
    const calf=smooth(.025,.12,y)*(1-smooth(.34,.51,y));
    const legBand=smooth(.055,.14,ax)*(1-smooth(.39,.52,ax));
    const legSlim=legBand*(.115*thigh+.085*calf);
    if(legSlim>0){
      const legCenter=Math.sign(x)*.145;
      x=legCenter+(x-legCenter)*(1-legSlim);
      z*=1-legBand*(.04*thigh+.028*calf);
    }

    // 얼굴 아래쪽만 조심스럽게 손질. 눈·귀·목은 변형하지 않는다.
    if(y>=1.34&&y<=1.60&&z>.05){
      const jaw=smooth(1.34,1.42,y)*(1-smooth(1.52,1.60,y));
      x*=1+.036*jaw;
      z*=1-.018*jaw;
    }

    bp.setXYZ(i,x,y,z);
  }
  bp.needsUpdate=true;
  bodyGeometry.computeVertexNormals();
  bodyGeometry.computeBoundingBox();
  bodyGeometry.computeBoundingSphere();

  group.add(cloneSkinnedMeshWithGeometry(
    bodySource,bodyGeometry,
    Array.isArray(bodySource.material)?bodySource.material.slice():bodySource.material,
    'kidscade_male_body'
  ));

  // 2) character_low 머리에는 눈 흰자/속눈썹/눈썹이 이미 들어 있다.
  //    별도 eyes 메시를 축소하면 기존 얼굴 화장과 틀어져 두 눈처럼 보인다.
  //    원본 눈 메시를 같은 정점/UV/가중치/위치로 사용하고, 별도 눈썹은 만들지 않는다.
  const eyeGeometry=eyesSource.geometry.clone();
  const maleEyes=cloneSkinnedMeshWithGeometry(
    eyesSource,
    eyeGeometry,
    Array.isArray(eyesSource.material)?eyesSource.material.slice():eyesSource.material,
    'kidscade_male_eyes'
  );
  maleEyes.userData={
    ...eyesSource.userData,
    generatedFrom:'eyes',
    eyeHeightScale:1,
    alignsWith:'character_low native face markings'
  };
  group.add(maleEyes);

  // 3) 눈썹은 원본 eyelashes의 독립된 좌/우 눈썹 2개 섬만 가져온다.
  //    이 얼굴은 본체에 눈가의 선이 이미 있으므로 다른 속눈썹은 절대 복제하지 않는다.
  const browGeometry=lashesSource.geometry.clone();
  const browPositions=browGeometry.getAttribute('position');
  const originalIndex=browGeometry.getIndex();
  if(!originalIndex)throw new Error('Original Chibi eyebrows require indexed triangles.');
  const eyebrowRegionFloor=1.76; // brows >=1.772, eyelashes <=1.726
  const kept=[];
  for(let j=0;j<originalIndex.count;j+=3){
    const a=originalIndex.getX(j),b=originalIndex.getX(j+1),c=originalIndex.getX(j+2);
    if(Math.min(browPositions.getY(a),browPositions.getY(b),browPositions.getY(c))>=eyebrowRegionFloor){
      kept.push(a,b,c);
    }
  }
  if(kept.length!==72){
    browGeometry.dispose();
    throw new Error('Chibi eyebrow source changed: expected 24 triangles but got '+kept.length/3);
  }
  browGeometry.setIndex(kept);
  const browCenterY=1.792;
  for(let i=0;i<browPositions.count;i++){
    const x=browPositions.getX(i),y=browPositions.getY(i),z=browPositions.getZ(i);
    browPositions.setXYZ(i,x*1.022,browCenterY+(y-browCenterY)*.70-.024,z+.010);
  }
  browPositions.needsUpdate=true;
  browGeometry.computeVertexNormals();
  browGeometry.computeBoundingBox();
  browGeometry.computeBoundingSphere();
  const maleBrows=cloneSkinnedMeshWithGeometry(
    lashesSource,browGeometry,makeSolidMaterial('#332723','Kidscade Male Brows'),
    'kidscade_male_brows'
  );
  maleBrows.userData={...lashesSource.userData,generatedFrom:'eyelashes',
    extractedBrowTriangles:kept.length/3,region:'two original eyebrow mesh islands only'};
  group.add(maleBrows);

  // 4) 기존 shirt의 topology/skinWeight를 그대로 쓰되, 소매 외곽만 확장한다.
  //    목선은 유지해 구멍이 커지지 않게 하고 어깨 앞쪽 여유를 둬 피부 관통을 방지한다.
  const tshirtMaterial=makeSolidMaterial('#4d78d6','Kidscade Male T-shirt');
  const tshirtGeometry=shirtSource.geometry.clone();
  const tp=tshirtGeometry.getAttribute('position');
  for(let i=0;i<tp.count;i++){
    let x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i);
    const shoulder=smooth(.88,1.03,y)*(1-smooth(1.15,1.24,y));
    const sleeve=smooth(.10,.23,Math.abs(x));
    // 몸통이 넓어진 만큼 셔츠도 여유 있게 맞추되, 기존 소매 가중치를 유지한다.
    x*=1.135+.065*shoulder*sleeve;
    z*=1.04+.065*shoulder;
    if(z>0)z+=.006*shoulder;
    tp.setXYZ(i,x,y,z);
  }
  tp.needsUpdate=true;
  tshirtGeometry.computeVertexNormals();
  tshirtGeometry.computeBoundingBox();
  tshirtGeometry.computeBoundingSphere();
  const maleTshirt=cloneSkinnedMeshWithGeometry(
    shirtSource,tshirtGeometry,tshirtMaterial,'kidscade_male_tshirt'
  );
  maleTshirt.userData={...shirtSource.userData,generatedFrom:'shirt',fit:'smooth shoulder/sleeve clearance'};
  group.add(maleTshirt);

  // 5) 반바지는 긴 pants를 압축하지 않는다.
  //    원본 ninjasuitshort의 topology/weights를 유지하며 밑단만 하체와 함께 살짝 슬림화한다.
  const shortsMaterial=makeSolidMaterial('#29446f','Kidscade Male Shorts');
  const shortsGeometry=shortsSource.geometry.clone();
  const sp=shortsGeometry.getAttribute('position');
  for(let i=0;i<sp.count;i++){
    let x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i);
    const ax=Math.abs(x);
    // 반바지 골반부도 몸체와 같은 구간에서 완만하게 좁혀 비율을 맞춘다.
    const pelvis=smooth(.43,.55,y)*(1-smooth(.74,.91,y));
    x*=1-.065*pelvis;
    if(z<0)z*=1-.080*pelvis;

    // 반바지 밑단도 조금 슬림하게. 허리/골반과 연결부에는 여유를 남긴다.
    const legOpening=smooth(.24,.37,y)*(1-smooth(.59,.75,y));
    const legBand=smooth(.055,.14,ax)*(1-smooth(.39,.52,ax));
    const openingTrim=.072*legOpening*legBand;
    const legCenter=Math.sign(x)*.145;
    x=legCenter+(x-legCenter)*(1-openingTrim);
    x*=1.015;
    z*=1.01-.018*legOpening*legBand;
    sp.setXYZ(i,x,y,z);
  }
  sp.needsUpdate=true;
  shortsGeometry.computeVertexNormals();
  shortsGeometry.computeBoundingBox();
  shortsGeometry.computeBoundingSphere();
  group.add(cloneSkinnedMeshWithGeometry(
    shortsSource,shortsGeometry,shortsMaterial,'kidscade_male_shorts'
  ));

  root.add(group);
  group.visible=true;
  ['kidscade_male_body','kidscade_male_eyes','kidscade_male_brows','kidscade_male_tshirt','kidscade_male_shorts']
    .forEach(name=>setNodeVisible(name,false));
  return group;
}

function makeUnlitMaterial(source){
  const material=new THREE.MeshBasicMaterial({
    color:source?.color?.clone?.()||new THREE.Color(0xffffff),
    map:source?.map||null,
    alphaMap:source?.alphaMap||null,
    transparent:!!source?.transparent,
    opacity:source?.opacity??1,
    alphaTest:source?.alphaTest??0,
    side:source?.side??THREE.FrontSide,
    vertexColors:!!source?.vertexColors
  });
  material.name=(source?.name||'material')+'__kidscade_unlit';
  material.userData.kidscadeGeneratedUnlit=true;
  return material;
}

function applyMaterialMode(useUnlit){
  if(!sourceScene)return;
  sourceScene.traverse(object=>{
    if(!object.isMesh)return;
    if(!originalMaterials.has(object.uuid)){
      originalMaterials.set(object.uuid,Array.isArray(object.material)?object.material.slice():object.material);
    }
    const original=originalMaterials.get(object.uuid);
    const current=Array.isArray(object.material)?object.material:[object.material];
    current.forEach(material=>{
      if(material?.userData?.kidscadeGeneratedUnlit)material.dispose?.();
    });
    object.material=useUnlit
      ?(Array.isArray(original)?original.map(makeUnlitMaterial):makeUnlitMaterial(original))
      :(Array.isArray(original)?original.slice():original);
  });
  $('materialModeLabel').textContent=useUnlit?'Unlit/NPR':'원본 PBR';
  setAssetStatus((useUnlit?'Unlit/NPR':'원본 PBR')+' 재질 · '+(currentPreset==='custom'?'사용자 조합':currentPreset));
}

function normalizeAvatar(){
  sourceScene.updateMatrixWorld(true);

  const body=getNode('character_low');
  let box=null;
  if(body){
    if(!body.geometry?.boundingBox)body.geometry?.computeBoundingBox?.();
    if(body.geometry?.boundingBox){
      box=body.geometry.boundingBox.clone().applyMatrix4(body.matrixWorld);
    }
  }
  if(!box||box.isEmpty())box=visibleBounds(sourceScene);
  if(!box||box.isEmpty())throw new Error('Chibi 캐릭터의 크기를 계산할 수 없습니다.');

  const size=box.getSize(new THREE.Vector3());
  const scale=size.y>0?TARGET_HEIGHT/size.y:1;
  sourceScene.scale.setScalar(scale);
  sourceScene.updateMatrixWorld(true);

  const groundBox=visibleBounds(sourceScene);
  if(!groundBox||groundBox.isEmpty())throw new Error('Chibi 캐릭터의 바닥 위치를 계산할 수 없습니다.');
  const center=groundBox.getCenter(new THREE.Vector3());
  sourceScene.position.x-=center.x;
  sourceScene.position.z-=center.z;
  sourceScene.position.y-=groundBox.min.y;
  sourceScene.updateMatrixWorld(true);
}

function uniqueBones(){
  const map=new Map();
  sourceScene?.traverse?.(object=>{
    if(!object.isSkinnedMesh)return;
    for(const bone of object.skeleton?.bones||[]){
      if(!map.has(bone.uuid))map.set(bone.uuid,bone);
    }
  });
  return [...map.values()];
}

function choosePrimarySkinnedMesh(){
  let best=null;
  sourceScene.traverse(object=>{
    if(!object.isSkinnedMesh)return;
    if(!best||(object.skeleton?.bones?.length||0)>(best.skeleton?.bones?.length||0))best=object;
  });
  return best;
}

function populateBoneList(){
  const bones=uniqueBones();
  $('boneList').innerHTML=bones.map(bone=>'<span>'+bone.name.replace(/^DEF-/,'')+'</span>').join('');
  $('boneCount').textContent=String(bones.length);
  return bones.length;
}

function clipLabel(name){
  return CLIP_LABELS[name]||name.replace(/^anim_/,'').replace(/anim_$/,'').replaceAll('_',' ').toUpperCase();
}

function populateAnimationButtons(){
  $('clipGrid').innerHTML=animations.map(clip=>
    '<button class="secondary" data-clip="'+clip.name+'">'+clipLabel(clip.name)+'</button>'
  ).join('');
}

function idleClipName(){
  return animations.find(c=>c.name==='anim_iddle')?.name
    ||animations.find(c=>c.name==='iddleanim_')?.name
    ||animations[0]?.name
    ||'';
}

/**
 * Locomotion variants retain source stride, foot-contact timing and all public
 * clip names, but rebalance the torso and upper-arm swing around each bone's
 * bind quaternion. Scaling the absolute Euler angles used to tilt the resting
 * pose as well as the movement, which caused unnatural shoulder posture.
 */
const MALE_WALK_POSITION_X=.30;
const MALE_RUN_POSITION_X=.38;
const MALE_WALK_SPINE_FACTORS={
  'DEF-spine':{roll:.38,yaw:.70},
  'DEF-spine001':{roll:.55,yaw:.85},
  'DEF-spine002':{roll:.72,yaw:.82},
  'DEF-spine003':{roll:.85,yaw:.72},
  'DEF-spine004':{roll:.90,yaw:.78}
};
const MALE_RUN_SPINE_FACTORS={
  'DEF-spine':{roll:.55,yaw:.78},
  'DEF-spine001':{roll:.65,yaw:.90},
  'DEF-spine002':{roll:.78,yaw:.88},
  'DEF-spine003':{roll:.90,yaw:.85},
  'DEF-spine004':{roll:.92,yaw:.90}
};

function isWalkClipName(name){
  return name==='anim_walk'||name==='walkanim_';
}

function isRunClipName(name){
  return name==='anim_run'||name==='runanim_';
}

function isMaleBodyVisible(){
  return !!getNode('kidscade_male_body')?.visible;
}

function sourceBone(name){
  const wanted=normalizeRuntimeBoneName(name);
  let found=null;
  sourceScene?.traverse?.(object=>{
    if(!found&&object.isBone&&normalizeRuntimeBoneName(object.name)===wanted)found=object;
  });
  return found;
}

function buildMaleLocomotionClip(sourceClip,settings){
  const result=sourceClip.clone();
  result.name=sourceClip.name;
  const base=new THREE.Quaternion();
  const invertedBase=new THREE.Quaternion();
  const delta=new THREE.Quaternion();
  const animated=new THREE.Quaternion();
  const euler=new THREE.Euler(0,0,0,'XYZ');

  for(const track of result.tracks){
    const dot=track.name.lastIndexOf('.');
    if(dot<0)continue;
    const rawBone=track.name.slice(0,dot);
    const bone=normalizeRuntimeBoneName(rawBone);
    const property=track.name.slice(dot+1);
    if(bone===normalizeRuntimeBoneName('DEF-spine')&&property==='position'){
      const values=track.values;
      let min=Infinity,max=-Infinity;
      for(let i=0;i<values.length;i+=3){
        min=Math.min(min,values[i]);
        max=Math.max(max,values[i]);
      }
      const center=(min+max)*.5;
      let lowY=Infinity,highY=-Infinity;
      for(let i=1;i<values.length;i+=3){
        lowY=Math.min(lowY,values[i]);
        highY=Math.max(highY,values[i]);
      }
      const centerY=(lowY+highY)*.5;
      for(let i=0;i<values.length;i+=3){
        values[i]=center+(values[i]-center)*settings.lateralScale;
        // RUN's vertical bounce is also a hip-position keyframe, not just torso roll.
        values[i+1]=centerY+(values[i+1]-centerY)*settings.verticalScale;
      }
      continue;
    }
    if(property!=='quaternion')continue;

    const factorEntry=Object.entries(settings.spineFactors)
      .find(([name])=>normalizeRuntimeBoneName(name)===bone);
    const factors=factorEntry?.[1];
    const upperArm=/upper[_-]?arm/i.test(bone);
    const thigh=/(?:thigh|upper[_-]?leg)/i.test(bone);
    const shin=/(?:shin|calf|lower[_-]?leg)/i.test(bone);
    // Foot tracks are intentionally untouched: the original contact timing stays intact.
    if(!factors&&!upperArm&&!thigh&&!shin)continue;

    const bindBone=sourceBone(rawBone);
    if(!bindBone)continue; // Unknown rig: use untouched source animation.
    base.copy(bindBone.quaternion).normalize();
    invertedBase.copy(base).invert();

    const values=track.values;
    for(let i=0;i<values.length;i+=4){
      animated.set(values[i],values[i+1],values[i+2],values[i+3]).normalize();
      delta.copy(invertedBase).multiply(animated).normalize();
      euler.setFromQuaternion(delta,'XYZ');
      if(factors){
        euler.y*=factors.yaw;
        euler.z*=factors.roll;
      }
      if(upperArm){
        euler.x*=settings.armPitch;
        euler.z*=settings.armRoll;
      }
      if(thigh){
        // Hip abduction (side-swing) caused the skating/skipping silhouette.
        // Keep knee/foot timing but damp wide lateral leg arcs around the bind pose.
        euler.x*=settings.thighPitch;
        euler.y*=settings.thighYaw;
        euler.z*=settings.thighRoll;
      }
      if(shin){
        // Small knee correction avoids a sharp kick when the thigh swing narrows.
        euler.x*=settings.shinPitch;
      }
      animated.copy(base).multiply(delta.setFromEuler(euler)).normalize();
      values[i]=animated.x;
      values[i+1]=animated.y;
      values[i+2]=animated.z;
      values[i+3]=animated.w;
    }
  }
  result.userData={
    ...sourceClip.userData,
    kidscadeMaleBalancedLocomotion:true,
    sourceClip:sourceClip.name,
    lateralScale:settings.lateralScale,
    verticalScale:settings.verticalScale,
    thighRollScale:settings.thighRoll
  };
  return result;
}

function buildMaleWalkClip(sourceClip){
  return buildMaleLocomotionClip(sourceClip,{
    lateralScale:MALE_WALK_POSITION_X,
    verticalScale:.72,
    spineFactors:MALE_WALK_SPINE_FACTORS,
    thighPitch:.92,
    thighYaw:.86,
    thighRoll:.62,
    shinPitch:.96,
    armPitch:1.06,
    armRoll:.88
  });
}

function buildMaleRunClip(sourceClip){
  return buildMaleLocomotionClip(sourceClip,{
    lateralScale:MALE_RUN_POSITION_X,
    verticalScale:.66,
    spineFactors:MALE_RUN_SPINE_FACTORS,
    thighPitch:.90,
    thighYaw:.83,
    thighRoll:.64,
    shinPitch:.94,
    armPitch:1.08,
    armRoll:.93
  });
}

function resolvePlaybackClip(sourceClip){
  if(!isMaleBodyVisible())return sourceClip;
  if(isWalkClipName(sourceClip.name))return maleWalkClips.get(sourceClip.name)||sourceClip;
  if(isRunClipName(sourceClip.name))return maleRunClips.get(sourceClip.name)||sourceClip;
  return sourceClip;
}

function syncActiveWalkStyle(){
  if(activeClip&&(isWalkClipName(activeClip)||isRunClipName(activeClip)))playClip(activeClip);
}

function syncQuickClip(){
  document.querySelectorAll('[data-quick-clip]').forEach(button=>{
    const target=animations.find(clip=>clipLabel(clip.name)===button.dataset.quickClip);
    button.classList.toggle('active',!!target&&target.name===activeClip);
  });
}

function playClip(name){
  if(!mixer)return;
  const sourceClip=animations.find(item=>item.name===name);
  if(!sourceClip)return;
  const clip=resolvePlaybackClip(sourceClip);
  const derived=clip!==sourceClip;
  const gaitBadge=$('gaitBadge');
  if(gaitBadge)gaitBadge.textContent=derived?'남자형 동작 보정 · '+clipLabel(name):'원본 동작 · '+clipLabel(name);

  activeClip=name;
  syncQuickClip();
  document.querySelectorAll('[data-clip]').forEach(button=>{
    button.classList.toggle('active',button.dataset.clip===name);
  });

  if(activeAction)activeAction.fadeOut(.12);
  const once=name==='anim_dying'||name==='dyinganim_';
  const next=mixer.clipAction(clip);
  next.reset();
  next.enabled=true;
  next.setEffectiveWeight(1);
  next.setEffectiveTimeScale(Number($('speed').value||1));
  next.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);
  next.clampWhenFinished=once;
  next.fadeIn(.12).play();
  activeAction=next;
}

function resetPose(){
  activeAction?.stop();
  activeAction=null;
  mixer?.stopAllAction();
  sourceScene?.traverse?.(object=>{
    if(object.isSkinnedMesh)object.skeleton?.pose?.();
  });
  activeClip='';
  syncQuickClip();
  document.querySelectorAll('[data-clip]').forEach(button=>button.classList.remove('active'));
  setStatus('원본 바인드 자세로 돌아왔습니다.');
}

function setCameraView(name){
  activeView=name;
  controls.target.set(0,TARGET_HEIGHT*.52,0);
  if(name==='face'){
    controls.target.set(0,TARGET_HEIGHT*.82,0);
    camera.position.set(0,TARGET_HEIGHT*.86,TARGET_HEIGHT*1.02);
  }
  else if(name==='front')camera.position.set(0,TARGET_HEIGHT*.76,TARGET_HEIGHT*2.25);
  else if(name==='side')camera.position.set(TARGET_HEIGHT*2.25,TARGET_HEIGHT*.76,0);
  else if(name==='back')camera.position.set(0,TARGET_HEIGHT*.76,-TARGET_HEIGHT*2.25);
  else camera.position.set(TARGET_HEIGHT*1.52,TARGET_HEIGHT*.82,TARGET_HEIGHT*1.72);
  controls.syncFromCamera();
  controls.update();
  document.querySelectorAll('[data-view],[data-quick-view]').forEach(button=>{
    button.classList.toggle('active',(button.dataset.view||button.dataset.quickView)===name);
  });
}

function refreshMetrics(){
  if(!avatarRoot)return;
  const triangles=countVisibleTriangles(avatarRoot);
  const bones=uniqueBones().length;
  $('triangleCount').textContent=triangles.toLocaleString();
  $('polyBadge').textContent=triangles.toLocaleString()+' triangles';
  $('boneCount').textContent=String(bones);
  $('animationCount').textContent=String(animations.length);
  $('rigBadge').textContent='✓ Chibi Rig · '+bones+' bones';
  $('clipBadge').textContent=animations.length+' clips';
  $('rigVersionLabel').textContent=(activeBodyFit==='male'?'남성형':'여성형')+' 독립 '+bones+'본 리그';
  $('modelInfoTip').textContent='남녀 개별 본 인스턴스 · 현재 '+selectedParts().length+'개 착용 파츠 · 내보내기 시 선택한 체형의 리그만 포함';
}

async function loadChibi(){
  clearAssetError();
  setReady(false);
  setAssetStatus('원본 Chibi GLB를 불러오는 중…');
  setStatus('Chibi GLB를 불러오는 중…');

  let GLTFLoader;
  try{
    ({GLTFLoader}=await import('../assets/vendor/three-r160/addons/loaders/GLTFLoader.js'));
  }catch(error){
    console.error(error);
    showAssetError('GLTFLoader를 불러오지 못했습니다. Three.js vendor 구성을 확인해 주세요.');
    return false;
  }

  let gltf;
  try{
    gltf=await new GLTFLoader().loadAsync(CHIBI_ASSET_URL+'?v=20261007-chibi12');
  }catch(error){
    console.error(error);
    showAssetError('<b>'+CHIBI_ASSET_URL+'</b> 파일을 찾지 못했습니다.<br>폴백 캐릭터는 사용하지 않습니다. 저장소의 실제 Chibi GLB 경로를 확인해 주세요.');
    return false;
  }

  sourceScene=gltf.scene;
  sourceScene.name='StylooChibiAllInOne';
  animations=gltf.animations||[];
  maleWalkClips=new Map(
    animations.filter(clip=>isWalkClipName(clip.name))
      .map(clip=>[clip.name,buildMaleWalkClip(clip)])
  );
  maleRunClips=new Map(
    animations.filter(clip=>isRunClipName(clip.name))
      .map(clip=>[clip.name,buildMaleRunClip(clip)])
  );
  originalMaterials=new Map();

  TOGGLE_NODES.forEach(name=>setNodeVisible(name,false));
  FEMALE_BASE_NODES.forEach(name=>setNodeVisible(name,true));
  const initial=new Set(PRESETS.student);
  TOGGLE_NODES.forEach(name=>setNodeVisible(name,initial.has(name)));

  try{
    normalizeAvatar();
  }catch(error){
    console.error(error);
    showAssetError('Chibi GLB는 열렸지만 캐릭터 크기/원점을 계산하지 못했습니다.');
    return false;
  }

  avatarRoot=new THREE.Group();
  avatarRoot.name='KidscadeChibiAvatar';
  avatarRoot.userData={
    type:'kidscade-chibi-avatar',
    source:CHIBI_SOURCE,
    sourceUrl:'https://styloo.itch.io/chibi',
    license:CHIBI_LICENSE,
    asset:CHIBI_ASSET_URL
  };
  avatarRoot.add(sourceScene);
  scene.add(avatarRoot);

  sourceScene.traverse(object=>{
    if(!object.isMesh)return;
    object.castShadow=true;
    object.receiveShadow=true;
    object.frustumCulled=false;
  });

  primarySkinnedMesh=choosePrimarySkinnedMesh();
  if(!primarySkinnedMesh){
    showAssetError('Chibi GLB에서 SkinnedMesh를 찾지 못했습니다.');
    scene.remove(avatarRoot);
    avatarRoot=null;
    return false;
  }

  try{
    createKidscadeBlueHoodie();
    createKidscadeMaleSet();
    createKidscadeMaleHairShort();
    repairKnightHairForOpenHead();
    createKidscadeHairCollection();
    createOutfitPack({getNode,cloneSkinnedMeshWithGeometry,makeSolidMaterial,makeRigidSkinnedPiece,resolveFirstBoneName});
    createAccessoryPack({getNode,cloneSkinnedMeshWithGeometry,makeSolidMaterial});
    rigScenes={female:sourceScene,male:cloneRiggedScene(sourceScene)};
    rigScenes.male.name='KidscadeMaleIndependentRig';
    const female=inspectRig(rigScenes.female),male=inspectRig(rigScenes.male);
    const shared=[...male.referencedBones].filter(bone=>female.referencedBones.has(bone));
    if(female.invalidBindings.length||male.invalidBindings.length||shared.length||
       female.referencedBones.size!==78||male.referencedBones.size!==78)
      throw Error('남녀 독립 리그 생성 실패: '+
        JSON.stringify({femaleBones:female.referencedBones.size,maleBones:male.referencedBones.size,
          sharedBones:shared.length,femaleErrors:female.invalidBindings.slice(0,3),
          maleErrors:male.invalidBindings.slice(0,3)}));
    activateRigScene('male');
  }catch(error){
    console.error(error);
    showAssetError('Chibi 본체는 열렸지만 커스텀 파츠 생성에 실패했습니다: '+(error?.message||error));
    scene.remove(avatarRoot);
    avatarRoot=null;
    return false;
  }

  // activateRigScene() already bound a mixer and helper to the male-only bones.
  populateBoneList();
  populateAnimationButtons();
  renderPartChecks();
  applyPreset('male');
  // The outfit/accessory thumbnails are lazy-rendered only when those tabs open.
  applyMaterialMode($('chibiUnlit').checked);
  setCameraView(activeView);

  setReady(true);
  if(accountStudio)applyAccountAvatar(accountServerAvatar);
  refreshPartChecks();
  refreshMetrics();
  clearAssetError();

  setAssetStatus('로드 완료 · 남자 기본형 선택 · WALK/RUN 보정 · '+uniqueBones().length+' bones · '+animations.length+' animations');
  setStatus('Chibi 제작실 준비 완료');

  const idle=idleClipName();
  if(idle)playClip(idle);
  return true;
}

function download(name,blob){
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1200);
}

function exportSpec(){
  if(!loaded)return;
  applyAccessoryFit();
  if(fitIntegrityIssues().length){
    setStatus('현재 체형과 맞지 않는 파츠를 내보낼 수 없습니다.',true);
    return;
  }
  const spec={
    version:1,
    type:'kidscade-chibi-avatar-spec',
    source:CHIBI_SOURCE,
    sourceUrl:'https://styloo.itch.io/chibi',
    license:CHIBI_LICENSE,
    asset:CHIBI_ASSET_URL,
    preset:currentPreset,
    bodyFit:activeBodyFit,
    enforcedFit:activeBodyFit,
    sharedPartIds:[...SHARED_FIT_PARTS],
    partLibraryVersion:'chibi-v5.6-strict-fit',
    rigIsolationVersion:'chibi-v5.7-independent-78-bone-rigs',
    accessoryLibrary:{count:ACCESSORY_COUNT,slots:ACCESSORY_SLOTS},
    outfitLibrary:OUTFIT_LIBRARY,
    materialMode:$('chibiUnlit').checked?'unlit-npr':'original-pbr',
    visibleParts:selectedParts(),
    triangles:countVisibleTriangles(avatarRoot),
    bones:uniqueBones().map(bone=>({
      name:bone.name,
      parent:bone.parent?.isBone?bone.parent.name:null
    })),
    clips:animations.map(clip=>({
      name:clip.name,
      duration:Number(clip.duration.toFixed(3))
    })),
    walkStyle:isMaleBodyVisible()?'grounded-boy-locomotion-v3':'source',
    coordinateSystem:{up:'Y',units:'meters',origin:'ground-center'}
  };
  download(
    'kidscade-chibi-'+currentPreset+'-spec.json',
    new Blob([JSON.stringify(spec,null,2)+'\n'],{type:'application/json'})
  );
  setStatus('아바타 규격 JSON을 저장했습니다.');
}

async function exportGlb(){
  if(!loaded||!avatarRoot)return;
  applyAccessoryFit();
  if(fitIntegrityIssues().length){
    setStatus('잘못된 체형 파츠가 남아 있어 GLB 내보내기를 중단했습니다.',true);
    return;
  }
  setStatus('GLB를 만드는 중…');

  const wasHelper=skeletonHelper?.visible;
  const resumeClip=activeClip;
  const resumeRotation=avatarRoot.rotation.y;
  if(skeletonHelper)skeletonHelper.visible=false;

  activeAction?.stop();
  mixer?.stopAllAction();
  sourceScene.traverse(object=>{
    if(object.isSkinnedMesh)object.skeleton?.pose?.();
  });
  avatarRoot.rotation.set(0,0,0);
  avatarRoot.updateMatrixWorld(true);

  const restore=()=>{
    avatarRoot.rotation.y=resumeRotation;
    if(skeletonHelper)skeletonHelper.visible=wasHelper;
    if(resumeClip)playClip(resumeClip);
  };

  let GLTFExporter;
  try{
    ({GLTFExporter}=await import('../assets/vendor/three-r160/addons/exporters/GLTFExporter.js'));
  }catch(error){
    restore();
    console.error(error);
    setStatus('GLB exporter를 불러오지 못했습니다.',true);
    return;
  }

  new GLTFExporter().parse(
    avatarRoot,
    result=>{
      restore();
      const blob=result instanceof ArrayBuffer
        ?new Blob([result],{type:'model/gltf-binary'})
        :new Blob([JSON.stringify(result)],{type:'model/gltf+json'});
      download('kidscade-chibi-'+currentPreset+'.glb',blob);
      setStatus('GLB 저장 완료 · 선택 파츠 + 원본 rig + '+animations.length+'개 애니메이션');
    },
    error=>{
      restore();
      console.error(error);
      setStatus('GLB 내보내기에 실패했습니다: '+(error?.message||error),true);
    },
    {
      binary:true,
      trs:true,
      onlyVisible:true,
      // Preserve 11 public clips, resolving tuned WALK/RUN for the male body.
      animations:animations.map(clip=>resolvePlaybackClip(clip)),
      includeCustomExtensions:false
    }
  );
}

function wireUi(){
  $('showBones').addEventListener('change',()=>{
    if(skeletonHelper)skeletonHelper.visible=$('showBones').checked;
  });

  const syncQuickSpeed=()=>{
    const value=Number($('speed').value);
    document.querySelectorAll('[data-quick-speed]').forEach(button=>{
      button.classList.toggle('active',Number(button.dataset.quickSpeed)===value);
    });
    if(activeAction)activeAction.setEffectiveTimeScale(value);
  };
  $('speed').addEventListener('input',syncQuickSpeed);
  document.querySelectorAll('[data-quick-speed]').forEach(button=>{
    button.addEventListener('click',()=>{
      $('speed').value=button.dataset.quickSpeed;
      syncQuickSpeed();
    });
  });
  document.querySelectorAll('[data-quick-clip]').forEach(button=>{
    button.addEventListener('click',()=>{
      const clip=animations.find(item=>clipLabel(item.name)===button.dataset.quickClip);
      if(clip)playClip(clip.name);
    });
  });
  document.querySelectorAll('[data-quick-view]').forEach(button=>{
    button.addEventListener('click',()=>setCameraView(button.dataset.quickView));
  });

  $('resetPose').addEventListener('click',resetPose);
  $('exportGlb').addEventListener('click',exportGlb);
  $('exportSpec').addEventListener('click',exportSpec);
  $('saveAccountChibi')?.addEventListener('click',saveAccountAvatar);

  $('clipGrid').addEventListener('click',event=>{
    const button=event.target.closest('[data-clip]');
    if(button)playClip(button.dataset.clip);
  });

  document.querySelectorAll('[data-view]').forEach(button=>{
    button.addEventListener('click',()=>setCameraView(button.dataset.view));
  });

  document.querySelectorAll('[data-chibi-preset]').forEach(button=>{
    button.addEventListener('click',()=>applyPreset(button.dataset.chibiPreset));
  });
  document.querySelectorAll('[data-body-fit]').forEach(button=>{
    button.addEventListener('click',()=>selectBodyFit(button.dataset.bodyFit));
  });
  document.querySelectorAll('[data-wardrobe-category]').forEach(button=>{
    button.addEventListener('click',()=>{
      activeWardrobeCategory=button.dataset.wardrobeCategory;
      renderPartChecks();
    });
  });

  $('chibiHair').addEventListener('change',event=>{
    applyHair(event.target.value);
    currentPreset='custom';
    document.querySelectorAll('[data-chibi-preset]').forEach(button=>button.classList.remove('active'));
  });

  $('chibiUnlit').addEventListener('change',event=>applyMaterialMode(event.target.checked));
  $('maleBrowPreview').addEventListener('change',event=>{
    if(currentPreset!=='male')return;
    setNodeVisible('kidscade_male_brows',event.target.checked);
    refreshMetrics();
  });

  $('wardrobeParts').addEventListener('change',event=>{
    const input=event.target.closest('[data-chibi-part]');
    if(!input)return;

    const part=input.dataset.chibiPart;
    if(accountStudio&&!input.checked&&ACCOUNT_REQUIRED.some(slot=>
      CHIBI_ACCOUNT_CATALOG[activeBodyFit][slot].includes(part)&&
      !CHIBI_ACCOUNT_CATALOG[activeBodyFit][slot].some(id=>id!==part&&getNode(id)?.visible))){
      input.checked=true;
      setStatus('계정 캐릭터는 머리·상의·하의·신발을 모두 착용해야 해요.');
      refreshPartChecks();
      return;
    }
    if(!compatiblePart(part)){refreshPartChecks();return;}
    const exclusive=LEGACY_OUTFIT_SLOTS[part]||PART_GROUP(part);
    const accessorySlot=ACCESSORY_SLOT(part);
    if(input.checked&&accessorySlot){
      TOGGLE_NODES.filter(name=>name!==part&&ACCESSORY_SLOT(name)===accessorySlot)
        .forEach(name=>setNodeVisible(name,false));
    }
    if(input.checked&&['top','bottom','shoes'].includes(exclusive)){
      TOGGLE_NODES.filter(name=>name!==part&&(LEGACY_OUTFIT_SLOTS[name]||PART_GROUP(name))===exclusive)
        .forEach(name=>setNodeVisible(name,false));
    }
    if(HAIR_NODES.includes(part)){
      applyHair(input.checked?part:'');
    }else{
      setNodeVisible(part,input.checked);
      applyAccessoryFit(input.checked?part:'');
      if(accountStudio)enforceAccountOutfit();
      renderPartChecks();
      refreshMetrics();
    }

    currentPreset='custom';
    document.querySelectorAll('[data-chibi-preset]').forEach(button=>button.classList.remove('active'));
    // Preserve the correct WALK/RUN clip when switching into a custom preset.
    if(part==='kidscade_male_body'||BASE_VARIANT_NODES.includes(part))syncActiveWalkStyle();
  });
}

function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-lastTime)/1000);
  lastTime=now;
  if(mixer&&!localVisualAudit)mixer.update(dt);
  if(avatarRoot&&!localVisualAudit&&$('autoRotate').checked)avatarRoot.rotation.y+=dt*.55;
  controls?.update();
  renderer?.render(scene,camera);
}

/** Local-only diagnostic hook used by the Chrome visual-audit runner.
 * It exposes sampled skeleton positions and deterministic poses, not auth or export APIs.
 * Regular production hosts never install this hook.
 */
function installLocalVisualAudit(){
  if(!localVisualAudit||!loaded)return;
  window.__kc3dAudit={
    ready:true,
    clips:animations.map(clip=>({name:clip.name,label:clipLabel(clip.name),duration:clip.duration})),
    hairCatalog(){
      return HAIR_NODES.map(name=>{
        const mesh=getNode(name);
        const positions=mesh?.geometry?.getAttribute('position');
        let fingerprint=2166136261;
        if(positions)for(let i=0;i<positions.array.length;i+=2){
          fingerprint=Math.imul(fingerprint ^ Math.round(positions.array[i]*100000),16777619);
        }
        return {name,available:!!mesh?.isSkinnedMesh,fit:PART_FIT(name),
          visible:!!mesh?.visible,
          vertices:positions?.count||0,
          preservedTempleTriangles:mesh?.userData?.preservedTempleTriangles||0,
          removedEyeLevelTriangles:mesh?.userData?.removedEyeLevelTriangles||0,
          templeBridgeVersion:mesh?.userData?.templeBridgeVersion||null,
          fingerprint:fingerprint>>>0};
      });
    },
    bodyFitAudit(){
      return {
        fit:activeBodyFit,
        incompatible:fitIntegrityIssues(),
        visibleParts:selectedParts(),
        availableParts:TOGGLE_NODES.filter(name=>compatiblePart(name)),
        presetButtons:[...document.querySelectorAll('[data-chibi-preset]')].map(el=>({
          name:el.dataset.chibiPreset,hidden:el.hidden,disabled:el.disabled
        })),
        fitRegistry:{
          male:[...MALE_FIT_PARTS],
          female:[...FEMALE_FIT_PARTS],
          shared:[...SHARED_FIT_PARTS]
        }
      };
    },
    rigIsolationAudit(){
      const male=inspectRig(rigScenes.male),female=inspectRig(rigScenes.female);
      const shared=[...male.referencedBones].filter(bone=>female.referencedBones.has(bone));
      const active=rigScenes[activeBodyFit];
      return {
        activeFit:activeBodyFit,
        maleBoneCount:male.referencedBones.size,
        femaleBoneCount:female.referencedBones.size,
        sharedBones:shared.length,
        activeAttached:active?.parent===avatarRoot,
        inactiveAttached:rigScenes[activeBodyFit==='male'?'female':'male']?.parent===avatarRoot,
        mixerBound:mixer?.getRoot()===active,
        issues:rigIntegrityIssues()
      };
    },
    garmentIntegrityAudit(){
      return {fit:activeBodyFit,garments:TOGGLE_NODES.filter(name=>GARMENT_SLOT(name)&&getNode(name)?.visible)
        .map(name=>({name,slot:GARMENT_SLOT(name),fit:PART_FIT(name)})),
        incompatible:TOGGLE_NODES.filter(name=>GARMENT_SLOT(name)&&getNode(name)?.visible&&!compatiblePart(name))};
    },
    equipmentAudit(){
      return {
        fit:activeBodyFit,
        selected:selectedParts(),
        visibleSlots:Object.fromEntries([...new Set(TOGGLE_NODES.map(equipmentSlot).filter(Boolean))]
          .map(slot=>[slot,TOGGLE_NODES.filter(name=>equipmentSlot(name)===slot&&getNode(name)?.visible)])),
        hair:HAIR_NODES.filter(name=>getNode(name)?.visible).map(name=>{
          const node=getNode(name);
          return {name,hatSafe:hatSafeHair.get(node)===node.geometry,
            baseUnmodified:originalHatHair.get(node)!==node.geometry};
        }),
        accessories:ACCESSORY_STYLES.filter(style=>getNode(style.id)?.visible).map(style=>({
          id:style.id,...getNode(style.id).userData.fitState
        }))
      };
    },
    accessoryCatalog(){
      return ACCESSORY_STYLES.map(style=>{
        const node=getNode(style.id);
        const skins=[];
        let vertices=0,hash=2166136261;
        node?.traverse(object=>{
          if(!object.isSkinnedMesh)return;
          skins.push({name:object.name,bones:object.skeleton?.bones.length||0});
          const p=object.geometry?.getAttribute('position');
          if(!p)return;
          vertices+=p.count;
          for(let i=0;i<p.array.length;i+=5)
            hash=Math.imul(hash^Math.round(p.array[i]*100000),16777619);
        });
        return {id:style.id,slot:style.slot,category:style.category,
          visible:!!node?.visible,meshCount:skins.length,skins,vertices,
          fingerprint:hash>>>0};
      });
    },
    accessoryThumbStatus(){
      return {
        cached:[...thumbnailCache.keys()],
        tiles:[...document.querySelectorAll('[data-part-thumb]')].map(el=>({
          name:el.dataset.partThumb,
          width:el.width,height:el.height,
          hasCache:thumbnailCache.has(el.dataset.partThumb)
        }))
      };
    },
    outfitCatalog(){
      return Object.entries(OUTFIT_LIBRARY).flatMap(([fit,categories])=>
        Object.entries(categories).flatMap(([category,names])=>names.map(name=>{
          const group=getNode(name);
          let shell=group?.isSkinnedMesh?group:group?.getObjectByName(name+'_shell');
          if(!shell)group?.traverse?.(object=>{if(!shell&&object.isSkinnedMesh)shell=object});
          const pos=shell?.geometry?.getAttribute('position');
          let hash=2166136261;
          if(pos)for(let i=0;i<pos.array.length;i+=3){
            hash=Math.imul(hash^Math.round(pos.array[i]*100000),16777619);
          }
          return {name,fit,category,available:!!shell?.isSkinnedMesh,
            visible:!!group?.visible,vertices:pos?.count||0,
            meshSafety:group?.userData?.safetyReport||null,
            fingerprint:hash>>>0,
            extras:group?.isGroup?group.children.length-1:0,
            rigBones:shell?.skeleton?.bones.length||0};
        }))
      );
    },
    garmentSkinAudit(){
      const reports=[];
      for(const style of OUTFIT_STYLES){
        const group=getNode(style.id);
        if(!group)continue;
        group.traverse(object=>{
          if(!object.isSkinnedMesh||!object.userData?.skinTransfer)return;
          const geometry=object.geometry;
          const indices=geometry.getAttribute('skinIndex');
          const weights=geometry.getAttribute('skinWeight');
          let unweighted=0,invalidBones=0,maximumDeviation=0;
          for(let i=0;i<weights.count;i++){
            let total=0;
            for(let k=0;k<4;k++){
              const weight=weights.getComponent(i,k);
              const index=indices.getComponent(i,k);
              total+=weight;
              if(!Number.isFinite(weight)||weight<0||
                  (weight>0&&(index<0||index>=object.skeleton.bones.length)))
                invalidBones++;
            }
            maximumDeviation=Math.max(maximumDeviation,Math.abs(total-1));
            if(total<.999)unweighted++;
          }
          reports.push({fit:style.fit,style:style.id,piece:object.name,
            transfer:object.userData.skinTransfer,
            bones:object.skeleton.bones.length,vertices:weights.count,
            unweighted,invalidBones,maximumDeviation});
        });
      }
      return reports;
    },
    garmentSurvey(){
      // Conservative animated-pose proximity diagnostic. Sampled 3D
      // vertex profiles can flag likely cloth/body overlaps, not certify zero
      // intersections; produce evidence for manual screenshot review.
      const body=getNode(activeBodyFit==='male'?'kidscade_male_body':'character_low');
      const garments=selectedParts().filter(name=>
        ['top','bottom'].includes(PART_GROUP(name)));
      const sampleMesh=(mesh,max)=>{
        if(!mesh?.isSkinnedMesh)return [];
        const count=mesh.geometry.getAttribute('position')?.count||0;
        const points=[];
        const stride=Math.max(1,Math.ceil(count/max));
        mesh.updateMatrixWorld(true);
        for(let i=0;i<count;i+=stride){
          const p=mesh.geometry.getAttribute('position');
          const vertex=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i));
          mesh.applyBoneTransform(i,vertex);
          vertex.applyMatrix4(mesh.matrixWorld);
          points.push(vertex);
        }
        return points;
      };
      const bodyPoints=sampleMesh(body,750);
      const out=[];
      for(const name of garments){
        const node=getNode(name);
        if(!node)continue;
        const shells=[];
        if(node.isSkinnedMesh)shells.push(node);
        node.traverse?.(object=>{if(object.isSkinnedMesh&&(object.name.endsWith('_shell')||object.name.endsWith('_body')))shells.push(object)});
        let tested=0,close=0,minimum=Infinity;
        for(const shell of shells){
          for(const g of sampleMesh(shell,200)){
            let nearest=Infinity;
            for(const b of bodyPoints){
              if(Math.abs(b.y-g.y)>.055)continue;
              nearest=Math.min(nearest,b.distanceToSquared(g));
            }
            if(nearest===Infinity)continue;
            const dist=Math.sqrt(nearest);
            minimum=Math.min(minimum,dist);tested++;
            if(dist<.008)close++;
          }
        }
        out.push({name,tested,closeSurfaceSamples:close,
          minimumVertexDistance:Number.isFinite(minimum)?Number(minimum.toFixed(5)):null,
          warning:'proximity only; cannot certify absence of triangle intersections'});
      }
      return out;
    },
    async roundtripExport(){
      const wasHelper=skeletonHelper?.visible;
      const previousClip=activeClip,previousRotation=avatarRoot.rotation.y;
      if(skeletonHelper)skeletonHelper.visible=false;
      activeAction?.stop();
      mixer?.stopAllAction();
      sourceScene.traverse(object=>{
        if(object.isSkinnedMesh)object.skeleton?.pose?.();
      });
      avatarRoot.rotation.set(0,0,0);
      avatarRoot.updateMatrixWorld(true);
      try{
        const [{GLTFExporter},{GLTFLoader}]=await Promise.all([
          import('../assets/vendor/three-r160/addons/exporters/GLTFExporter.js'),
          import('../assets/vendor/three-r160/addons/loaders/GLTFLoader.js')
        ]);
        const binary=await new GLTFExporter().parseAsync(avatarRoot,{
          binary:true,trs:true,onlyVisible:true,
          animations:animations.map(clip=>resolvePlaybackClip(clip)),
          includeCustomExtensions:false
        });
        if(!(binary instanceof ArrayBuffer))throw new Error('GLB exporter returned non-binary payload');
        const gltf=await new GLTFLoader().parseAsync(binary,'');
        const names=[],skins=[];
        gltf.scene.traverse(object=>{
          names.push(object.name);
          if(object.isSkinnedMesh)skins.push({name:object.name,bones:object.skeleton.bones.length});
        });
        return {bytes:binary.byteLength,clips:gltf.animations.map(clip=>clip.name),
          skins,partNames:selectedParts(),nodeNames:names,
          fit:activeBodyFit};
      }finally{
        avatarRoot.rotation.y=previousRotation;
        if(skeletonHelper)skeletonHelper.visible=wasHelper;
        if(previousClip)playClip(previousClip);
      }
    },
    sample(label,view,fraction){
      const source=animations.find(clip=>clip.name===label||clipLabel(clip.name)===label);
      if(!source)throw new Error('Unknown Chibi animation: '+label);
      if(!(fraction>=0&&fraction<1))throw new Error('Frame fraction outside [0,1)');
      mixer.stopAllAction();
      activeAction=null;
      playClip(source.name);
      activeAction.stopFading();
      activeAction.setEffectiveWeight(1);
      activeAction.setEffectiveTimeScale(1);
      mixer.setTime(0);
      mixer.setTime(source.duration*fraction);
      setCameraView(view);
      avatarRoot.rotation.y=0;
      scene.updateMatrixWorld(true);
      renderer.render(scene,camera);
      const bones={};
      uniqueBones().forEach(bone=>{
        if(!/(?:foot|toe|thigh|shin|spine|pelvis)/i.test(bone.name))return;
        const p=bone.getWorldPosition(new THREE.Vector3());
        bones[bone.name]=[p.x,p.y,p.z].map(value=>Number(value.toFixed(5)));
      });
      return {
        clip:source.name,view,fraction,
        selectedParts:selectedParts(),
        triangles:countVisibleTriangles(avatarRoot),
        skeletonBones:uniqueBones().length,
        sampledBones:bones,
        canvas:{width:$('view').width,height:$('view').height}
      };
    }
  };
}

function prepareAccountStudioLayout(){
  if(!accountStudio||accountPreview)return;
  const head=document.querySelector('.top');
  const title=head?.querySelector('h1');
  if(title)title.textContent='내 3D 캐릭터 꾸미기';
  const subtitle=head?.querySelector('.muted');
  if(subtitle)subtitle.textContent='원하는 헤어와 옷을 고르고, 나만의 3D 캐릭터를 만들어 보세요.';
  const toolbar=$('kc3dAccountActions');
  if(toolbar){
    const save=$('saveAccountChibi'),status=$('status');
    if(save)toolbar.append(save);
    if(status)toolbar.append(status);
  }
  const card=document.querySelector('.left-rail .body-fit-switch')?.closest('.card');
  const heading=card?.querySelector('h2');
  if(heading)heading.textContent='캐릭터 형태';
  const stage=document.querySelector('.canvas-card');
  if(stage&&!stage.querySelector('.kc3d-preview-title')){
    const line=document.createElement('div');
    line.className='kc3d-preview-title';
    line.innerHTML='<strong>내 캐릭터</strong><small>드래그해서 돌려보기</small>';
    stage.prepend(line);
  }
  document.querySelectorAll('[data-quick-clip]').forEach(button=>{
    const labels={IDLE:'서기',WALK:'걷기',RUN:'달리기',JUMP:'점프'};
    button.textContent=labels[button.dataset.quickClip]||button.textContent;
  });
  document.querySelector('[data-kc3d-switch-2d]')?.addEventListener('click',()=>{
    if(window.parent!==window)window.parent.postMessage({
      type:'kidscade:avatar-switch-mode',mode:'2d'
    },location.origin);
    else location.href='/avatar-studio.html';
  });
}

async function boot(){
  const ok=await authorize();
  if(!ok)return;
  prepareAccountStudioLayout();
  if(accountStudio){
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==window.parent)return;
      if(event.data?.type==='kidscade:account-chibi-result'&&!event.data.ok){
        setStatus('계정 동기화에 실패했어요. 네트워크를 확인하고 다시 저장해 주세요.',true);
      }
    });
    $('exportGlb').closest('.export-actions')?.classList.add('hidden');
    $('exportSpec').closest('.export-actions')?.classList.add('hidden');
    document.querySelector('[data-wardrobe-category="costume"]')?.setAttribute('hidden','');
    if(accountPreview)$('saveAccountChibi')?.setAttribute('hidden','');
    if(accountPreview){
      document.querySelectorAll('button,input,select').forEach(el=>{el.tabIndex=-1;});
      $('autoRotate').checked=false;
    }
  }
  initScene();
  wireUi();
  requestAnimationFrame(loop);
  if(await loadChibi())installLocalVisualAudit();
}

boot();
