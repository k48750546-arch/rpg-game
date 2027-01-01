"use strict";

const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");
const T = 32, W = 20, H = 14;
const $ = id => document.getElementById(id);

ctx.imageSmoothingEnabled = false;

const screens = [
  $("titleScreen"),
  $("gameScreen"),
  $("battleScreen")
];

const party = [
  {name:"アルト",role:"勇者",lv:1,hp:32,maxHp:32,mp:12,maxMp:12,atk:8,def:5,exp:0,next:20,weapon:"旅人の剣",armor:"布の服",skills:["ほのお"]},
  {name:"リナ",role:"魔法使い",lv:1,hp:22,maxHp:22,mp:20,maxMp:20,atk:5,def:3,exp:0,next:20,weapon:"木の杖",armor:"旅人の服",skills:["メラ","ホイミ"]},
  {name:"ガイル",role:"戦士",lv:1,hp:40,maxHp:40,mp:5,maxMp:5,atk:10,def:8,exp:0,next:20,weapon:"銅の剣",armor:"革の鎧",skills:[]},
  {name:"フィア",role:"僧侶",lv:1,hp:26,maxHp:26,mp:18,maxMp:18,atk:6,def:4,exp:0,next:20,weapon:"聖なる杖",armor:"旅人の服",skills:["ホイミ"]}
];

const maps = {
"始まりの村":[
"33333333333333333333",
"30000000000000000003",
"30000000000000000003",
"30000011111100000003",
"30000010000100000003",
"30000010000100000003",
"30000010000100000003",
"30000111111111000003",
"30000100000001000003",
"30000100000001000003",
"30000100000001111003",
"30000100000000000003",
"30000000000000000003",
"33333333333333333333"
],
"緑の平原":[
"33333333333333333333",
"30000000000000000003",
"30000000000000000003",
"30001111100000000003",
"30001000100000000003",
"30001000111110000003",
"30001000000010000003",
"30001111110010000003",
"30000000010010000003",
"30000000011110000003",
"30000000000000000003",
"30000000000000000003",
"30000000000000000003",
"33333333333333333333"
],
"精霊の森":[
"33333333333333333333",
"33300030003000333333",
"33000000000000003333",
"30000000000000000033",
"30030000030000000033",
"30030011110003000033",
"30000010000003000033",
"30000010000000000033",
"33000011110000000333",
"33300000000000003333",
"33300000000000003333",
"33000000000000003333",
"33330000000000333333",
"33333333333333333333"
],
"古代の洞窟":[
"33333333333333333333",
"30000000000000000003",
"30000000000000000003",
"30001111000011110003",
"30001001000010010003",
"30001001000010010003",
"30001111000011110003",
"30000000000000000003",
"30000111111111000003",
"30000100000001000003",
"30000100000001000003",
"30000111111111000003",
"30000000000000000003",
"33333333333333333333"
]
};

const state = {
  x:9,y:8,facing:"down",
  area:"始まりの村",
  gold:120,potions:3,crystals:0,
  steps:0,areaSteps:0,
  flags:{forestBoss:false,caveBoss:false},
  opened:{}
};

// ---------- MAP EXIT SETTINGS ----------
// 各マップの入口と出口を設定
const mapExits = {
  "始まりの村": [
    { x: 1, y: 1, name: "緑の平原" }
  ],

  "緑の平原": [
    { x: 18, y: 12, name: "始まりの村" },
    { x: 10, y: 5, name: "精霊の森" },
    { x: 10, y: 9, name: "古代の洞窟" }
  ],

  "精霊の森": [
    { x: 2, y: 7, name: "緑の平原" }
  ],

  "古代の洞窟": [
    { x: 2, y: 2, name: "緑の平原" }
  ]
};

const chests = {
"始まりの村:4,3":{gold:80,potions:1},
"緑の平原:15,3":{gold:120,potions:2},
"精霊の森:5,5":{gold:180,potions:2},
"古代の洞窟:14,10":{gold:300,potions:3,crystals:1}
};

let enemy = null;
let turn = "player";
let actor = 0;
let cooldown = 0;

function screen(target){
  screens.forEach(s=>s.classList.add("hidden"));
  target.classList.remove("hidden");
}

function tile(x,y){
  if(x<0||y<0||x>=W||y>=H)return 3;
  return Number(maps[state.area][y][x]);
}

function person(x,y,color,hero=false){
  const a=x*T,b=y*T;
  ctx.fillStyle="#263444";
  ctx.fillRect(a+9,b+23,5,7);
  ctx.fillRect(a+18,b+23,5,7);
  ctx.fillStyle=color;
  ctx.fillRect(a+7,b+10,18,15);
  ctx.fillStyle="#efc49a";
  ctx.fillRect(a+9,b+2,14,12);
  ctx.fillStyle=hero?"#593f2b":"#4c352a";
  ctx.fillRect(a+8,b+1,16,5);
}

function draw(){
  ctx.clearRect(0,0,640,448);

  for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
      const t=tile(x,y);
      const px=x*T,py=y*T;
      const cave=state.area==="古代の洞窟";
      const forest=state.area==="精霊の森";

      ctx.fillStyle=t===1
        ?(cave?"#756b61":"#c8ad78")
        :t===3
        ?(cave?"#353b46":"#315f3b")
        :(cave?"#55515a":forest?"#397b4d":"#5c9b50");

      ctx.fillRect(px,py,T,T);

      if(t===0){
        ctx.fillStyle="#4d8c45";
        ctx.fillRect(px+4,py+7,3,3);
        ctx.fillRect(px+23,py+20,2,3);
      }

      if(t===3&&!cave){
        ctx.fillStyle="#704b32";
        ctx.fillRect(px+13,py+22,7,10);
        ctx.fillStyle="#47814a";
        ctx.fillRect(px+1,py+10,30,14);
      }
    }
  }

  if(state.area==="始まりの村"){
    person(7,6,"#d9a5c2");
    person(12,5,"#d8d0a2");
    person(10,10,"#d9c3f2");
  }

  if(state.area==="精霊の森")person(10,7,"#9ed6a1");
  if(state.area==="古代の洞窟")person(10,8,"#b9b5a8");

  for(const k in chests){
    const [area,pos]=k.split(":");
    if(area!==state.area||state.opened[k])continue;
    const [x,y]=pos.split(",").map(Number);
    ctx.fillStyle="#9b5c2e";
    ctx.fillRect(x*T+6,y*T+12,20,15);
    ctx.fillStyle="#f0d17c";
    ctx.fillRect(x*T+14,y*T+12,4,15);
  }

  // 次のマップへの入口を表示
  drawMapExits();

  // プレイヤー
  person(state.x,state.y,"#f3d18a",true);
  renderUI();
}

// ---------- MAP EXIT DRAWING ----------
function drawMapExits(){
  const exits = mapExits[state.area] || [];

  exits.forEach(exit => {
    const px = exit.x * T;
    const py = exit.y * T;

    // 入口の光
    ctx.fillStyle = "rgba(255, 215, 80, 0.38)";
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 15, 0, Math.PI * 2);
    ctx.fill();

    // 入口の枠
    ctx.strokeStyle = "#ffe17a";
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 5, py + 5, 22, 22);

    // 矢印
    ctx.fillStyle = "#fff4b0";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("▶", px + 16, py + 16);

    // 行き先ラベル
    ctx.font = "bold 12px sans-serif";
    const labelWidth = ctx.measureText(exit.name).width + 12;
    ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
    ctx.fillRect(px + 16 - labelWidth / 2, py - 19, labelWidth, 17);
    ctx.fillStyle = "#ffe17a";
    ctx.fillText(exit.name, px + 16, py - 10.5);
  });

  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

function renderUI(){
  $("areaName").textContent=state.area;
  $("coordHint").textContent=`歩数 ${state.steps}　結晶 ${state.crystals}/1`;
  $("topStatus").textContent=state.crystals
    ?"星の結晶を手に入れた"
    :"星の結晶を探す旅";

  $("partyStatus").innerHTML=party.map(c=>`
    <div class="member">
      <div class="member-head">
        <b>${c.name} <small>${c.role}</small></b>
        <span>Lv.${c.lv}</span>
      </div>
      <div class="statline">
        <span>HP ${c.hp}/${c.maxHp}</span>
        <span>MP ${c.mp}/${c.maxMp}</span>
      </div>
      <div class="mini-track">
        <div class="mini-fill" style="width:${100*c.hp/c.maxHp}%"></div>
      </div>
    </div>
  `).join("");
}

function msg(text,callback){
  $("messageText").textContent=text;
  $("messageBox").classList.remove("hidden");
  $("messageNext").onclick=()=>{
    $("messageBox").classList.add("hidden");
    if(callback)callback();
  };
}

function save(){
  localStorage.setItem("fantasyChroniclesSave",
    JSON.stringify({state,party}));
}

function start(){
  Object.assign(state,{
    x:9,y:8,facing:"down",
    area:"始まりの村",
    gold:120,potions:3,crystals:0,
    steps:0,areaSteps:0,
    flags:{forestBoss:false,caveBoss:false},
    opened:{}
  });

  const hp=[32,22,40,26];
  const mp=[12,20,5,18];
  const atk=[8,5,10,6];
  const def=[5,3,8,4];

  party.forEach((c,i)=>{
    Object.assign(c,{
      lv:1,exp:0,next:20,
      hp:hp[i],maxHp:hp[i],
      mp:mp[i],maxMp:mp[i],
      atk:atk[i],def:def[i]
    });
  });

  screen($("gameScreen"));
  draw();
  msg("アルトたちの冒険が始まった！ 村の外へ出て、緑の平原を目指そう。");
  save();
}

function enter(area,x,y){
  state.area=area;
  state.x=x;
  state.y=y;
  state.areaSteps=0;
  cooldown=3;
  draw();
  msg(`${area}にたどり着いた。探索を始めよう！`);
  save();
}

// ---------- MAP MOVEMENT ----------
function move(dx,dy){
  if($("gameScreen").classList.contains("hidden"))return;
  if(!$("messageBox").classList.contains("hidden"))return;
  if(!$("modal").classList.contains("hidden"))return;

  state.facing=dx===1?"right":dx===-1?"left":dy===1?"down":"up";

  const x=state.x+dx;
  const y=state.y+dy;

  if(![0,1,5].includes(tile(x,y)))return;

  state.x=x;
  state.y=y;
  state.steps++;
  state.areaSteps++;

  // 始まりの村 → 緑の平原
  if(state.area==="始まりの村"&&x===1&&y===1){
    enter("緑の平原",18,12);
    return;
  }

  // 緑の平原 → 始まりの村
  if(state.area==="緑の平原"&&x===18&&y===12){
    enter("始まりの村",1,1);
    return;
  }

  // 緑の平原 → 精霊の森
  if(state.area==="緑の平原"&&x===10&&y===5){
    enter("精霊の森",3,7);
    return;
  }

  // 精霊の森 → 緑の平原
  if(state.area==="精霊の森"&&x===2&&y===7){
    enter("緑の平原",10,6);
    return;
  }

  // 緑の平原 → 古代の洞窟
  if(state.area==="緑の平原"&&x===10&&y===9){
    enter("古代の洞窟",3,2);
    return;
  }

  // 古代の洞窟 → 緑の平原
  if(state.area==="古代の洞窟"&&x===2&&y===2){
    enter("緑の平原",10,10);
    return;
  }

  draw();

  if(cooldown>0)cooldown--;

  if(
    ["緑の平原","精霊の森","古代の洞窟"].includes(state.area)
    &&state.areaSteps%5===0
    &&cooldown===0
  ){
    battle();
    return;
  }

  // 森のボス
  if(state.area==="精霊の森"&&!state.flags.forestBoss&&x===15&&y===7){
    boss("森の守護者",115,15,6,90,100,"🌳","forest");
  }

  // 洞窟のボス
  if(state.area==="古代の洞窟"&&!state.flags.caveBoss&&x===16&&y===11){
    boss("古代の魔竜",180,20,9,180,250,"🐉","cave");
  }

  save();
}

function interact(){
  if(!$("messageBox").classList.contains("hidden")){
    $("messageNext").click();
    return;
  }

  const directions={
    up:[0,-1],down:[0,1],
    left:[-1,0],right:[1,0]
  };

  const [dx,dy]=directions[state.facing];
  const x=state.x+dx;
  const y=state.y+dy;
  const key=`${state.area}:${x},${y}`;

  if(chests[key]){
    if(state.opened[key]){
      return msg("宝箱は空っぽだ。");
    }

    const reward=chests[key];
    state.opened[key]=true;
    state.gold+=reward.gold;
    state.potions+=reward.potions;
    state.crystals+=reward.crystals||0;

    draw();
    save();

    return msg(
      `宝箱を開けた！ ${reward.gold}G、やくそう${reward.potions}個${reward.crystals?"、星の結晶":""}を手に入れた！`
    );
  }

  if(state.area==="始まりの村"&&x===7&&y===6){
    return msg("村人「北の平原には魔物が出る。森と洞窟にも道があるらしいぞ！」");
  }

  if(state.area==="始まりの村"&&x===12&&y===5){
    return shop();
  }

  if(state.area==="始まりの村"&&x===10&&y===10){
    return msg("宿屋の主人「20Gで休んでいくかい？」",inn);
  }

  if(state.area==="精霊の森"&&x===10&&y===7){
    return msg("森の精霊「星の結晶は古代の洞窟の最奥に眠っています……」");
  }

  if(state.area==="古代の洞窟"&&x===10&&y===8){
    return msg("石碑「光を求める者よ。仲間と力を合わせよ。」");
  }

  msg("あたりを調べた。しかし、特に何も見つからなかった。");
}

function shop(){
  $("modalTitle").textContent="道具屋";
  $("modalContent").innerHTML=`
    <p>商人「やくそうは20Gだよ！」</p>
    <div class="modal-row">
      <span>やくそう ×${state.potions}</span>
      <button id="buy">購入（20G）</button>
    </div>
    <p>所持金：${state.gold}G</p>
  `;
  $("modal").classList.remove("hidden");

  $("buy").onclick=()=>{
    if(state.gold<20)return alert("ゴールドが足りません");
    state.gold-=20;
    state.potions++;
    shop();
    draw();
    save();
  };
}

function inn(){
  choice("宿屋",[
    {
      label:"20Gで休む",
      fn:()=>{
        if(state.gold<20)return msg("ゴールドが足りない！");
        state.gold-=20;
        party.forEach(c=>{
          c.hp=c.maxHp;
          c.mp=c.maxMp;
        });
        draw();
        save();
        msg("ゆっくり休んだ。HPとMPが全回復した！");
      }
    },
    {label:"やめる",fn:()=>{}}
  ]);
}

function choice(title,items){
  $("modalTitle").textContent=title;
  $("modalContent").innerHTML=`
    <div class="modal-actions">
      ${items.map((item,i)=>`
        <button data-i="${i}">${item.label}</button>
      `).join("")}
    </div>
  `;

  $("modal").classList.remove("hidden");

  $("modalContent").querySelectorAll("button").forEach((button,i)=>{
    button.onclick=()=>{
      $("modal").classList.add("hidden");
      items[i].fn();
    };
  });
}

function battle(){
  const pools={
    "緑の平原":[
      ["スライム","●",18,5,1,8,5],
      ["おおネズミ","🐀",25,7,2,12,8]
    ],
    "精霊の森":[
      ["森のゴブリン","👺",34,9,3,18,12],
      ["マンドラゴラ","🌱",40,10,4,22,16]
    ],
    "古代の洞窟":[
      ["どうくつコウモリ","🦇",42,11,4,25,18],
      ["石のゴーレム","🗿",58,13,7,35,25]
    ]
  };

  const list=pools[state.area]||pools["緑の平原"];
  const e=list[Math.floor(Math.random()*list.length)];

  begin({
    name:e[0],icon:e[1],
    hp:e[2],atk:e[3],def:e[4],
    exp:e[5],gold:e[6]
  });
}

function boss(name,hp,atk,def,exp,gold,icon,id){
  begin({name,hp,atk,def,exp,gold,icon,boss:id});
}

function begin(e){
  enemy={...e,maxHp:e.hp};
  state.inBattle=true;
  cooldown=4;

  $("battleArea").textContent=state.area;
  $("enemySprite").textContent=e.icon;
  $("enemyName").textContent=e.name;
  $("enemyHpBar").style.width="100%";
  $("enemyHpText").textContent=`HP ${e.hp}/${e.hp}`;
  $("battleLog").textContent=`${e.name}があらわれた！`;

  screen($("battleScreen"));
  turn="player";
  actor=0;
  partyUI();
  nextActor();
}

function partyUI(){
  $("battleParty").innerHTML=party.map(c=>`
    <div class="battle-member">
      <b>${c.name} Lv.${c.lv}</b><br>
      HP ${c.hp}/${c.maxHp}<br>
      MP ${c.mp}/${c.maxMp}
    </div>
  `).join("");
}

function log(text){
  $("battleLog").textContent=text;
  partyUI();
}

function nextActor(){
  while(actor<party.length&&party[actor].hp<=0)actor++;

  if(actor>=party.length){
    enemyTurn();
    return;
  }

  $("battleLog").textContent=
    `${party[actor].name}の行動を選んでください。`;
}

function command(cmd){
  if(turn!=="player")return;

  const c=party[actor];
  if(!c||c.hp<=0)return;

  if(cmd==="attack"){
    const damage=Math.max(
      1,c.atk+Math.floor(Math.random()*4)-enemy.def
    );

    enemy.hp=Math.max(0,enemy.hp-damage);
    log(`${c.name}の攻撃！ ${damage}のダメージ！`);
    after();
    return;
  }

  if(cmd==="magic"){
    if(!c.skills.length){
      return log("じゅもんを覚えていない！");
    }

    return choice(
      "じゅもん",
      c.skills.map(skill=>({
        label:skill,
        fn:()=>spell(c,skill)
      }))
    );
  }

  if(cmd==="item"){
    return choice("どうぐ",[
      {
        label:`やくそう ×${state.potions}`,
        fn:()=>{
          if(!state.potions){
            return log("やくそうを持っていない！");
          }

          const target=party.find(
            x=>x.hp>0&&x.hp<x.maxHp
          )||c;

          target.hp=Math.min(target.maxHp,target.hp+25);
          state.potions--;

          log(`${target.name}のHPが回復した！`);
          after();
        }
      }
    ]);
  }

  if(cmd==="run"){
    if(enemy.boss){
      return log("ボスからは逃げられない！");
    }

    if(Math.random()<0.65){
      state.inBattle=false;
      screen($("gameScreen"));
      draw();
      msg("うまく逃げ切れた！");
    }else{
      log("逃げられない！");
      enemyTurn();
    }
  }
}

function spell(c,skill){
  const cost=skill==="メラ"?3:skill==="ほのお"?4:3;

  if(c.mp<cost){
    return log("MPが足りない！");
  }

  c.mp-=cost;

  if(skill==="ホイミ"){
    const target=party.find(
      x=>x.hp>0&&x.hp<x.maxHp
    )||c;

    target.hp=Math.min(target.maxHp,target.hp+22);
    log(`${target.name}のHPが回復した！`);
  }else{
    const damage=(skill==="メラ"?14:18)
      +Math.floor(Math.random()*8);

    enemy.hp=Math.max(0,enemy.hp-damage);
    log(`${c.name}の${skill}！ ${damage}ダメージ！`);
  }

  after();
}

function after(){
  $("enemyHpBar").style.width=
    `${100*enemy.hp/enemy.maxHp}%`;

  $("enemyHpText").textContent=
    `HP ${enemy.hp}/${enemy.maxHp}`;

  if(enemy.hp<=0){
    win();
    return;
  }

  actor++;
  nextActor();
}

function enemyTurn(){
  turn="enemy";

  const targets=party.filter(c=>c.hp>0);

  if(!targets.length){
    lose();
    return;
  }

  const target=targets[
    Math.floor(Math.random()*targets.length)
  ];

  const damage=Math.max(
    1,enemy.atk+Math.floor(Math.random()*3)-target.def
  );

  target.hp=Math.max(0,target.hp-damage);

  log(
    `${enemy.name}の攻撃！ ${target.name}は${damage}ダメージ！`
  );

  if(!party.some(c=>c.hp>0)){
    setTimeout(lose,700);
    return;
  }

  setTimeout(()=>{
    turn="player";
    actor=0;
    nextActor();
  },650);
}

function win(){
  party.forEach(c=>{
    c.exp+=enemy.exp;

    if(c.exp>=c.next){
      c.exp-=c.next;
      c.lv++;
      c.next=Math.floor(c.next*1.5);
      c.maxHp+=5;
      c.maxMp+=2;
      c.atk+=2;
      c.def++;
      c.hp=c.maxHp;
      c.mp=c.maxMp;
    }
  });

  state.gold+=enemy.gold;

  if(enemy.boss==="forest"){
    state.flags.forestBoss=true;
  }

  if(enemy.boss==="cave"){
    state.flags.caveBoss=true;
    state.crystals=1;
  }

  state.inBattle=false;

  log(
    `${enemy.name}をたおした！ 経験値${enemy.exp}・${enemy.gold}G！`
  );

  setTimeout(()=>{
    screen($("gameScreen"));
    draw();
    save();

    msg(
      enemy.boss==="cave"
      ?"古代の魔竜を倒した！ 星の結晶を手に入れた！"
      :"戦闘に勝利した！"
    );
  },950);
}

function lose(){
  state.inBattle=false;

  party.forEach(c=>{
    c.hp=Math.max(1,Math.floor(c.maxHp*.35));
    c.mp=Math.floor(c.maxMp*.3);
  });

  state.gold=Math.floor(state.gold*.8);
  state.area="始まりの村";
  state.x=9;
  state.y=8;

  screen($("gameScreen"));
  draw();
  save();

  msg("パーティーは村へ運ばれた……所持金の一部を失った。");
}

function menu(type){
  const titles={
    status:"キャラクター",
    items:"どうぐ",
    equipment:"そうび",
    save:"セーブ"
  };

  let html="";

  if(type==="status"){
    html=party.map(c=>`
      <div class="modal-row">
        <span>
          <b>${c.name}</b>（${c.role}） Lv.${c.lv}<br>
          HP ${c.hp}/${c.maxHp} MP ${c.mp}/${c.maxMp}<br>
          攻撃 ${c.atk} 守備 ${c.def} EXP ${c.exp}/${c.next}
        </span>
      </div>
    `).join("");
  }

  if(type==="items"){
    html=`
      <div class="modal-row">
        <span>やくそう ×${state.potions}</span>
        <button id="use">使う</button>
      </div>
      <p>所持金 ${state.gold}G / 星の結晶 ${state.crystals}</p>
    `;
  }

  if(type==="equipment"){
    html=party.map(c=>`
      <div class="modal-row">
        <span>
          <b>${c.name}</b><br>
          武器：${c.weapon}<br>
          防具：${c.armor}
        </span>
        <span>攻 ${c.atk} / 守 ${c.def}</span>
      </div>
    `).join("");
  }

  if(type==="save"){
    html=`
      <p>冒険状況をこのブラウザに保存します。</p>
      <button id="saveNow">セーブする</button>
    `;
  }

  $("modalTitle").textContent=titles[type];
  $("modalContent").innerHTML=html;
  $("modal").classList.remove("hidden");

  if(type==="save"){
    $("saveNow").onclick=()=>{
      save();
      $("modalContent").innerHTML="<p>セーブしました！</p>";
    };
  }

  if(type==="items"){
    $("use").onclick=()=>{
      const target=party.find(
        c=>c.hp>0&&c.hp<c.maxHp
      );

      if(!state.potions||!target){
        return alert("使えるやくそう、または回復が必要な仲間がいません");
      }

      target.hp=Math.min(target.maxHp,target.hp+25);
      state.potions--;

      menu("items");
      draw();
      save();
    };
  }
}

function load(){
  const raw=localStorage.getItem("fantasyChroniclesSave");
  if(!raw)return false;

  try{
    const data=JSON.parse(raw);
    Object.assign(state,data.state);
    data.party.forEach((c,i)=>Object.assign(party[i],c));

    screen($("gameScreen"));
    draw();
    return true;
  }catch(error){
    return false;
  }
}

document.addEventListener("keydown",event=>{
  const key=event.key.toLowerCase();

  if(["arrowup","w"].includes(key)){
    event.preventDefault();
    move(0,-1);
  }

  if(["arrowdown","s"].includes(key)){
    event.preventDefault();
    move(0,1);
  }

  if(["arrowleft","a"].includes(key)){
    event.preventDefault();
    move(-1,0);
  }

  if(["arrowright","d"].includes(key)){
    event.preventDefault();
    move(1,0);
  }

  if(key===" "||key==="enter"){
    event.preventDefault();
    interact();
  }
});

document.querySelectorAll("[data-move]").forEach(button=>{
  button.addEventListener("pointerdown",event=>{
    event.preventDefault();

    const direction=button.dataset.move;

    move(
      direction==="left"?-1:direction==="right"?1:0,
      direction==="up"?-1:direction==="down"?1:0
    );
  });
});

$("talkBtn").onclick=interact;

document.querySelectorAll("[data-menu]").forEach(button=>{
  button.onclick=()=>menu(button.dataset.menu);
});

document.querySelectorAll("[data-command]").forEach(button=>{
  button.onclick=()=>command(button.dataset.command);
});

$("newGameBtn").onclick=start;

$("continueBtn").onclick=()=>{
  if(!load())alert("セーブデータがありません");
};

$("closeModal").onclick=()=>{
  $("modal").classList.add("hidden");
};

draw();
