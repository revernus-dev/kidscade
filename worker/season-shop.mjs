import {seasonAt,seasonProfile} from './seasons.mjs';

const catalog=[
  {id:'cape',name:'별빛 망토',price:200,term:'구매 후 30일'},
  {id:'orbit',name:'시즌 별자리',price:300,term:'이번 시즌 종료까지'},
  {id:'crown',name:'챔피언 왕관',price:0,term:'시즌 누적 1,000 SP 달성 · 영구'}
];
const scenes=[
  ['햇살 교실',0],['초록 들판',0],['방과 후 운동장',100],['벚꽃 산책길',100],
  ['노을 옥상',250],['비 오는 도시',250],['별빛 캠핑장',500],['해저 아쿠아리움',500],
  ['오로라 설원',1000],['하늘 위 공중도시',1000],['크리스마스 마을',700],['눈 내리는 겨울밤',700],
  ['꿈의 경기장',0,'trivia_zoolympic.mastery','동물 올림픽 숙련'],
  ['산호 궁전',0,'job_scuba_diver.hadal_mission','잠수부 심해 미션'],
  ['보랏빛 은하',0,'science_cosmic_growth.black_hole','우주 성장 블랙홀'],
  ['단풍 다리',0,'high_bridge_builder.distinct_crossings_20','다리야 버텨줘! 서로 다른 20단계 성공'],
  ['복숭아빛 해돋이',50],['달빛 산책',150]
].map(([name,price,goal,label],tile)=>({name,price,goal,tile,id:'scene-'+tile,
  term:price?'이번 시즌 종료까지':label?label+' · 영구':'기본 제공'}));

export async function background(db,student,now=Date.now()){
  try{
    const row=await db.prepare('SELECT item,expires FROM season_background WHERE student_id=? AND (expires IS NULL OR expires>?)').bind(student,now).first();
    return {...(scenes.find(s=>s.id===row?.item)||scenes[0]),expires:row?.expires??null,worn:true,owned:true};
  }catch(error){
    if(/no such table: (?:main\.)?season_background\b/i.test(String(error?.message)))return null;
    throw error;
  }
}
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});

// Attendance is server-dated and separate from competitive scores.
export async function attendancePoints(db,student,current,previous=current){
  try {
    const {results}=await db.prepare(`SELECT season,SUM(points) total FROM season_attendance
      WHERE student_id=? AND season IN (?,?) GROUP BY season`).bind(student,current,previous).all();
    return new Map(results.map(row=>[row.season,row.total]));
  } catch(error) {
    // Keep existing purchases and profile reads available before migration 0026.
    if(/no such table: (?:main\.)?season_attendance\b/i.test(String(error?.message)))return new Map();
    throw error;
  }
}

export async function shop(request,db,student,now=Date.now()){
  const season=seasonAt(now);
  const {id}=season;
  let scene=await background(db,student,now);
  if(request.method==='GET'&&request.headers.get('x-kidscade-outfit')==='1'){
    const worn=await wornItem(db,student);
    const product=catalog.find(p=>p.id===worn?.item);
    return reply({ok:true,now,items:[...(product?[{...product,theme:worn.theme,expires:worn.expires,worn:true}]:[]),...(scene?[scene]:[])]});
  }
  let input,item;
  if(request.method==='POST'){
    if(request.headers.get('origin')!==new URL(request.url).origin||
       !/^application\/json\b/i.test(request.headers.get('content-type')||''))return reply({ok:false},403);
    input=await request.json().catch(()=>null);
    if(input?.action==='attendance'){
      const day=new Date(now+9*3600000).toISOString().slice(0,10);
      const grant=await db.prepare(`INSERT INTO season_attendance(student_id,season,day,points)
        SELECT ?,?,?,5 + CASE COUNT(*) + 1
          WHEN 5 THEN 15 WHEN 10 THEN 25 WHEN 20 THEN 50 WHEN 30 THEN 100 ELSE 0 END
        FROM season_attendance WHERE student_id=? AND season=?
        ON CONFLICT(student_id,season,day) DO NOTHING RETURNING points`)
        .bind(student,id,day,student,id).first();
      return reply({ok:true,day,delta:grant?.points||0});
    }
    item=catalog.find(x=>x.id===input?.item)||(scene&&scenes.find(x=>x.id===input?.item));
    if(!item||input.season!==id||!['buy','wear','remove'].includes(input.action))return reply({ok:false},400);
  }else if(request.method!=='GET')return reply({ok:false},405);

  const rows=await db.prepare(`SELECT season,game_id,SUM(value) best FROM season_bests
    WHERE student_id=? AND season=? GROUP BY game_id`).bind(student,id).all();
  const bonus=await attendancePoints(db,student,id);
  const earned=seasonProfile(season,rows.results).earned+(bonus.get(id)||0);
  let goals=[];
  if(scene){
    const state=await db.prepare("SELECT state_json FROM student_accounts WHERE id=?").bind(student).first();
    try{goals=JSON.parse(state?.state_json)?.wardrobeGoals}catch{}
    if(!Array.isArray(goals))goals=[];
  }
  const unlocked=p=>!p.price&&p.tile!=null&&(!p.goal||goals.includes(p.goal));
  if(item?.tile!=null&&input.action!=='buy'){
    if(input.action==='remove'){
      await db.prepare('DELETE FROM season_background WHERE student_id=? AND item=?').bind(student,item.id).run();
    }else{
      const order=item.price?await db.prepare('SELECT bought,expires FROM season_orders WHERE student_id=? AND season=? AND item=? AND expires>?')
        .bind(student,id,item.id,now).first():null;
      if(!order&&!unlocked(item))return reply({ok:false},403);
      await db.prepare('INSERT OR REPLACE INTO season_background(student_id,item,bought,expires) VALUES(?,?,?,?)')
        .bind(student,item.id,order?.bought??now,order?.expires??null).run();
    }
    scene=await background(db,student,now);
  }else if(input?.action==='buy'){
    if(item.tile!=null&&!item.price)return reply({ok:false},403);
    if(item.id==='crown'&&earned<1000)return reply({ok:false},403);
    const expires=item.id==='cape'?now+30*86400000:item.id==='orbit'||item.tile!=null?season.end:null;
    // One statement serializes competing purchases. Earnings only increase within the season.
    await db.prepare(`INSERT OR IGNORE INTO season_orders(student_id,season,item,price,bought,expires)
      SELECT ?,?,?,?,?,? WHERE
        (SELECT COALESCE(SUM(price),0) FROM season_orders WHERE student_id=? AND season=?) + ? <= ?
        AND NOT EXISTS(SELECT 1 FROM season_orders WHERE student_id=? AND item=?
          AND (expires IS NULL OR expires>?))`)
      .bind(student,id,item.id,item.price,now,expires,student,id,item.price,earned,student,item.id,now).run();
  }else if(input?.action==='wear'){
    await db.prepare(`INSERT INTO season_outfit(student_id,item,bought)
      SELECT student_id,item,bought FROM season_orders WHERE student_id=? AND item=?
        AND (expires IS NULL OR expires>?)
      ON CONFLICT(student_id) DO UPDATE SET item=excluded.item,bought=excluded.bought`)
      .bind(student,item.id,now).run();
  }else if(input){
    await db.prepare('DELETE FROM season_outfit WHERE student_id=? AND item=?').bind(student,item.id).run();
  }

  const {results}=await db.prepare(`SELECT o.item,o.season,o.price,o.expires,s.item AS worn
    FROM season_orders o LEFT JOIN season_outfit s ON s.student_id=o.student_id AND s.bought=o.bought AND s.item=o.item
    WHERE o.student_id=? AND (o.season=? OR o.expires IS NULL OR o.expires>?)`)
    .bind(student,id,now).all();
  const spent=results.reduce((sum,r)=>sum+(r.season===id?r.price:0),0);
  const items=(scene?[...catalog,...scenes]:catalog).map(product=>{
    if(product.tile!=null)return {...product,owned:unlocked(product)||results.some(r=>r.item===product.id&&r.expires>now),
      worn:scene.id===product.id,available:!!product.price&&earned-spent>=product.price&&!results.some(r=>r.item===product.id),
      expires:results.find(r=>r.item===product.id)?.expires??null};
    const owned=results.find(r=>r.item===product.id&&(r.expires===null||r.expires>now));
    const used=results.some(r=>r.item===product.id&&r.season===id);
    const theme=Number((owned?.season||id).split('-')[1]);
    return {...product,theme,owned:!!owned,worn:owned?.worn===product.id,expires:owned?.expires??null,
      used,available:!used&&!owned&&earned-spent>=product.price&&(product.id!=='crown'||earned>=1000)};
  });
  const changed=items.find(r=>r.id===item?.id);
  const ok=!input||(input.action==='buy'?changed.owned:input.action==='wear'?changed.worn:!changed.worn);
  return reply({ok,season:id,title:season.title,seasonEnd:season.end,now,earned,spent,balance:earned-spent,items},ok?200:409);
}

export async function wornItem(db,student){
  return db.prepare(`SELECT o.item,o.expires,CAST(substr(o.season,-1) AS INTEGER) AS theme FROM season_outfit s JOIN season_orders o
    ON s.student_id=o.student_id AND s.item=o.item AND s.bought=o.bought
    WHERE s.student_id=? AND (o.expires IS NULL OR o.expires>?)`).bind(student,Date.now()).first();
}
