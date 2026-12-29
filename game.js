// FANTASY CHRONICLES - 初期プレイアブル版
// HTML / CSS / JavaScript Canvas RPG

const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const TILE = 32;
const MAP_W = 20, MAP_H = 14;

// 0:草 1:道 2:水 3:木 4:家 5:看板
const map = [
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
];

const characters = [
  {id:"hero",name:"アルト",role:"勇者",lv:1,hp:32,maxHp:32,mp:12,maxMp:12,atk:8,def:5,exp:0,next:20,weapon:"旅人の剣",armor:"布の服",color:"#f2d18a",skills:["ほのお"]},
  {id:"mage",name:"リナ",role:"魔法使い",lv:1,hp:22,maxHp:22,mp:20,maxMp:20,atk:5,def:3,exp:0,next:20,weapon:"木の杖",armor:"旅人の服",color:"#9fc8ed",skills:["メラ","ホイミ"]},
  {id:"guard",name:"ガイル",role:"戦士",lv:1,hp:40,maxHp:40,mp:5,maxMp:5,atk:10,def:8,exp:0,next:20,weapon:"銅の剣",armor:"革の鎧",color:"#d98d70",skills:[]},
  {id:"healer",name:"フィア",role:"僧侶",lv:1,hp:26,maxHp:26,mp:18,maxMp:18,atk:6,def:4,exp:0,next:20,weapon:"聖なる杖",armor:"旅人の服",color:"#d9c3f2",skills:["ホイミ"]}
];

let state = {
  x: 9, y: 8, facing:"down", area:"始まりの村",
  gold:120, potions:3, crystals:0, steps:0, inBattle:false,
  flags:{forestBoss:false}
};
let enemy = null;
let battleTurn = "player";
let activeActor = 0;
let messageQueue = [];
let currentMessage = "";
let encounterCooldown = 0;

const $ = id => document.getElementById(id);
const titleScreen = $("titleScreen"), gameScreen = $("gameScreen"), battleScreen = $("battleScreen");

function showScreen(screen){
  [titleScreen,gameScreen,battleScreen].forEach(s=>s.classList.add("hidden"));
  screen.classList.remove("hidden");
}
function tileAt(x,y){
  if(y<0||y>=MAP_H||x<0||x>=MAP_W)return 3;
  return Number(map[y][x]);
}
function drawMap(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(let y=0;y<MAP_H;y++) for(let x=0;x<MAP_W;x++){
    const t=tileAt(x,y), px=x*TILE, py=y*TILE;
    ctx.fillStyle = t===1 ? "#c8ad78" : t===2 ? "#397fa5" : "#5c9b50";
    ctx.fillRect(px,py,TILE,TILE);
    if(t===0){
      ctx.fillStyle="#4d8c45";ctx.fillRect(px+4,py+7,3,3);ctx.fillRect(px+23,py+20,2,3);
    } else if(t===1){
      ctx.fillStyle="#b89b68";ctx.fillRect(px+5,py+8,3,2);ctx.fillRect(px+22,py+23,4,2);
    } else if(t===3){
      ctx.fillStyle="#315f3b";ctx.fillRect(px+4,py+3,24,23);
      ctx.fillStyle="#704b32";ctx.fillRect(px+13,py+22,7,10);
      ctx.fillStyle="#47814a";ctx.fillRect(px+1,py+10,30,14);
    } else if(t===4){
      ctx.fillStyle="#a94f3f";ctx.fillRect(px+3,py+7,26,22);
      ctx.fillStyle="#e3c58a";ctx.fillRect(px+7,py+12,18,17);
      ctx.fillStyle="#684633";ctx.fillRect(px+14,py+20,6,9);
      ctx.fillStyle="#78442f";ctx.beginPath();ctx.moveTo(px+1,py+8);ctx.lineTo(px+16,py-3);ctx.lineTo(px+31,py+8);ctx.fill();
    } else if(t===5){
      ctx.fillStyle="#765132";ctx.fillRect(px+14,py+10,4,22);
      ctx.fillStyle="#f0d18a";ctx.fillRect(px+7,py+5,18,12);
    }
  }
  // NPCs
  drawPerson(7,6,"#d9a5c2"); drawPerson(12,5,"#d8d0a2");
  // Player
  drawPerson(state.x,state.y,"#f3d18a",true);
}
function drawPerson(x,y,color,isPlayer=false){
  const px=x*TILE,py=y*TILE;
  ctx.fillStyle="#263444";ctx.fillRect(px+9,py+23,5,7);ctx.fillRect(px+18,py+23,5,7);
  ctx.fillStyle=color;ctx.fillRect(px+7,py+10,18,15);
  ctx.fillStyle="#efc49a";ctx.fillRect(px+9,py+2,14,12);
  ctx.fillStyle=isPlayer?"#593f2b":"#4c352a";ctx.fillRect(px+8,py+1,16,5);
  ctx.fillStyle="#263444";ctx.fillRect(px+12,py+7,2,2);ctx.fillRect(px+19,py+7,2,2);
}
function render(){
  drawMap(); updatePartyUI();
  $("areaName").textContent=state.area;
}
function updatePartyUI(){
  $("partyStatus").innerHTML=characters.map(c=>`
    <div class="member">
      <div class="member-head"><span>${c.name} <small>${c.role}</small></span><span>Lv.${c.lv}</span></div>
      <div class="statline"><span>HP ${c.hp}/${c.maxHp}</span><span>MP ${c.mp}/${c.maxMp}</span></div>
      <div class="mini-track"><div class="mini-fill" style="width:${100*c.hp/c.maxHp}%"></div></div>
    </div>`).join("");
}
function showMessage(text, callback){
  currentMessage=text; $("messageText").textContent=text;
  $("messageBox").classList.remove("hidden");
  $("messageNext").onclick=()=>{
    $("messageBox").classList.add("hidden");
    if(callback)callback();
  };
}
function startGame(){
  state.x=9;state.y=8;state.gold=120;state.potions=3;state.crystals=0;state.steps=0;
  characters.forEach((c,i)=>{c.lv=1;c.exp=0;c.hp=c.maxHp=[32,22,40,26][i];c.mp=c.maxMp=[12,20,5,18][i];});
  showScreen(gameScreen);render();
  showMessage("アルトたちの冒険が始まった！ まずは村の外へ出て、世界を見てみよう。");
  saveGame();
}
function canWalk(x,y){return [0,1,5].includes(tileAt(x,y));}
function move(dx,dy){
  if(gameScreen.classList.contains("hidden")||!$("messageBox").classList.contains("hidden"))return;
  state.facing=dx===1?"right":dx===-1?"left":dy===1?"down":"up";
  const nx=state.x+dx,ny=state.y+dy;
  if(!canWalk(nx,ny)){render();return;}
  state.x=nx;state.y=ny;state.steps++;
  render();
  if(encounterCooldown>0)encounterCooldown--;
  // 村の外周を越えると草原へ
  if(state.x===1&&state.y===1){state.area="緑の平原";$("topStatus").textContent="緑の平原を探索中";}
  if(state.area==="緑の平原" && state.steps%5===0 && encounterCooldown===0){startBattle();return;}
  if(state.x===9&&state.y===8&&state.steps>20&&state.area==="緑の平原"){
    state.area="始まりの村";$("topStatus").textContent="星の結晶を探す旅";
  }
  render();
}
function interact(){
  if(!$("messageBox").classList.contains("hidden")){$("messageNext").click();return;}
  const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  const [dx,dy]=dirs[state.facing],x=state.x+dx,y=state.y+dy;
  if((x===7&&y===6)||(x===7&&y===5)){
    showMessage("村人「北の平原には魔物が出るそうだ。準備を忘れずにな！」");return;
  }
  if((x===12&&y===5)||(x===12&&y===4)){
    showMessage("旅の商人「薬草を持っているかい？ 冒険には欠かせないよ。」");return;
  }
  const t=tileAt(x,y);
  if(t===5){showMessage("看板「この先、緑の平原。魔物に注意！」");return;}
  showMessage("あたりを調べた。しかし、特に何も見つからなかった。");
}
function startBattle(){
  state.inBattle=true;encounterCooldown=5;
  const pool=[
    {name:"スライム",icon:"●",hp:18,atk:5,def:1,exp:8,gold:5},
    {name:"おおネズミ",icon:"🐀",hp:25,atk:7,def:2,exp:12,gold:8},
    {name:"森のゴブリン",icon:"👺",hp:34,atk:9,def:3,exp:18,gold:12}
  ];
  enemy={...pool[Math.floor(Math.random()*pool.length)],maxHp:0};
  enemy.maxHp=enemy.hp;
  $("battleArea").textContent=state.area;
  $("enemySprite").textContent=enemy.icon;
  $("enemyName").textContent=enemy.name;
  $("battleLog").textContent=`${enemy.name}があらわれた！`;
  $("enemyHpBar").style.width="100%";$("enemyHpText").textContent=`HP ${enemy.hp}/${enemy.maxHp}`;
  updateBattleParty();showScreen(battleScreen);battleTurn="player";activeActor=0;
}
function updateBattleParty(){
  $("battleParty").innerHTML=characters.map(c=>`<div class="battle-member"><b>${c.name} Lv.${c.lv}</b><br>HP ${c.hp}/${c.maxHp}<br>MP ${c.mp}/${c.maxMp}</div>`).join("");
}
function logBattle(text){$("battleLog").textContent=text;updateBattleParty();}
function living(){return characters.filter(c=>c.hp>0);}
function nextActor(){
  while(activeActor<characters.length&&characters[activeActor].hp<=0)activeActor++;
  if(activeActor>=characters.length){enemyTurn();return;}
  $("battleLog").textContent=`${characters[activeActor].name}の行動を選んでください。`;
}
function playerCommand(cmd){
  if(battleTurn!=="player")return;
  const c=characters[activeActor];
  if(!c||c.hp<=0)return;
  if(cmd==="attack"){
    const damage=Math.max(1,c.atk+Math.floor(Math.random()*4)-enemy.def);
    enemy.hp=Math.max(0,enemy.hp-damage);
    logBattle(`${c.name}の攻撃！ ${enemy.name}に${damage}のダメージ！`);
    afterPlayerAction();return;
  }
  if(cmd==="magic"){
    const spells=c.skills;
    if(!spells.length){logBattle(`${c.name}はじゅもんを覚えていない！`);return;}
    openBattleChoice("じゅもん",spells.map(s=>({label:s,action:()=>castSpell(c,s)})));
    return;
  }
  if(cmd==="item"){
    openBattleChoice("どうぐ",[{label:`やくそう ×${state.potions}`,action:()=>{
      if(state.potions<=0){logBattle("やくそうを持っていない！");return;}
      const target=characters.find(x=>x.hp>0&&x.hp<x.maxHp)||c;
      target.hp=Math.min(target.maxHp,target.hp+25);state.potions--;
      logBattle(`${target.name}はやくそうを使った。HPが回復した！`);afterPlayerAction();
    }}]);
    return;
  }
  if(cmd==="run"){
    if(Math.random()<.65){showScreen(gameScreen);state.inBattle=false;render();showMessage("うまく逃げ切れた！");}
    else{logBattle("逃げられない！");enemyTurn();}
  }
}
function openBattleChoice(title,choices){
  $("modalTitle").textContent=title;
  $("modalContent").innerHTML=`<div class="modal-actions">${choices.map((x,i)=>`<button data-choice="${i}">${x.label}</button>`).join("")}</div>`;
  $("modal").classList.remove("hidden");
  $("modalContent").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{$("modal").classList.add("hidden");choices[i].action();});
}
function castSpell(c,s){
  if(s==="メラ"){
    if(c.mp<3){logBattle("MPが足りない！");return;}
    c.mp-=3;const d=14+Math.floor(Math.random()*8);enemy.hp=Math.max(0,enemy.hp-d);
    logBattle(`${c.name}はメラを唱えた！ ${d}のダメージ！`);
  }else if(s==="ほのお"){
    if(c.mp<4){logBattle("MPが足りない！");return;}
    c.mp-=4;const d=18+Math.floor(Math.random()*8);enemy.hp=Math.max(0,enemy.hp-d);
    logBattle(`${c.name}はほのおを放った！ ${d}のダメージ！`);
  }else if(s==="ホイミ"){
    if(c.mp<3){logBattle("MPが足りない！");return;}
    c.mp-=3;const target=characters.find(x=>x.hp>0&&x.hp<x.maxHp)||c;
    target.hp=Math.min(target.maxHp,target.hp+22);logBattle(`${c.name}はホイミを唱えた！ ${target.name}のHPが回復！`);
  }
  afterPlayerAction();
}
function afterPlayerAction(){
  $("enemyHpBar").style.width=`${100*enemy.hp/enemy.maxHp}%`;
  $("enemyHpText").textContent=`HP ${enemy.hp}/${enemy.maxHp}`;
  if(enemy.hp<=0){winBattle();return;}
  activeActor++;nextActor();
}
function enemyTurn(){
  battleTurn="enemy";
  const targets=living();
  if(!targets.length){loseBattle();return;}
  const target=targets[Math.floor(Math.random()*targets.length)];
  const d=Math.max(1,enemy.atk+Math.floor(Math.random()*3)-target.def);
  target.hp=Math.max(0,target.hp-d);
  logBattle(`${enemy.name}の攻撃！ ${target.name}は${d}のダメージを受けた！`);
  if(!living().length){setTimeout(loseBattle,700);return;}
  setTimeout(()=>{battleTurn="player";activeActor=0;nextActor();},650);
}
function winBattle(){
  characters.forEach(c=>{
    c.exp+=enemy.exp;
    if(c.exp>=c.next){c.exp-=c.next;c.lv++;c.next=Math.floor(c.next*1.5);c.maxHp+=5;c.maxMp+=2;c.atk+=2;c.def+=1;c.hp=c.maxHp;c.mp=c.maxMp;}
  });
  state.gold+=enemy.gold;state.inBattle=false;
  logBattle(`${enemy.name}をたおした！ 経験値${enemy.exp}・${enemy.gold}Gを手に入れた！`);
  setTimeout(()=>{showScreen(gameScreen);render();showMessage("戦闘に勝利した！ パーティーの経験値とゴールドを獲得。");saveGame();},1100);
}
function loseBattle(){
  state.inBattle=false;characters.forEach(c=>{c.hp=Math.max(1,Math.floor(c.maxHp*.35));c.mp=Math.floor(c.maxMp*.3);});
  state.gold=Math.floor(state.gold*.8);showScreen(gameScreen);render();
  showMessage("パーティーは村へ運ばれた……所持金の一部を失った。");
}
function openModal(type){
  const title={status:"キャラクター",items:"どうぐ",equipment:"そうび",save:"セーブ"}[type];
  $("modalTitle").textContent=title;
  let html="";
  if(type==="status")html=characters.map(c=>`<div class="modal-row"><span><b>${c.name}</b>（${c.role}） Lv.${c.lv}<br>HP ${c.hp}/${c.maxHp}　MP ${c.mp}/${c.maxMp}<br>攻撃 ${c.atk}　守備 ${c.def}　経験値 ${c.exp}/${c.next}</span></div>`).join("");
  if(type==="items")html=`<div class="modal-row"><span>やくそう ×${state.potions}<br><small>HPを25回復する</small></span><button id="usePotion">使う</button></div><div class="modal-row"><span>所持ゴールド</span><b>${state.gold} G</b></div>`;
  if(type==="equipment")html=characters.map(c=>`<div class="modal-row"><span><b>${c.name}</b><br>武器：${c.weapon}<br>防具：${c.armor}</span><span>攻 ${c.atk} / 守 ${c.def}</span></div>`).join("");
  if(type==="save")html=`<p>現在の冒険状況をこのブラウザに保存します。</p><button id="saveNow">セーブする</button><p class="small">セーブデータは同じブラウザ・端末で利用できます。</p>`;
  $("modalContent").innerHTML=html;$("modal").classList.remove("hidden");
  if(type==="items")$("usePotion").onclick=()=>{
    if(state.potions<=0){alert("やくそうがありません");return;}
    const target=characters.find(c=>c.hp>0&&c.hp<c.maxHp);
    if(!target){alert("回復が必要な仲間はいません");return;}
    target.hp=Math.min(target.maxHp,target.hp+25);state.potions--;openModal("items");render();
  };
  if(type==="save")$("saveNow").onclick=()=>{saveGame();$("modalContent").innerHTML="<p>セーブしました！</p>";};
}
function saveGame(){
  const data={state,characters};
  localStorage.setItem("fantasyChroniclesSave",JSON.stringify(data));
}
function loadGame(){
  const raw=localStorage.getItem("fantasyChroniclesSave");
  if(!raw)return false;
  try{
    const data=JSON.parse(raw);state={...state,...data.state};
    data.characters.forEach((saved,i)=>Object.assign(characters[i],saved));
    showScreen(gameScreen);render();return true;
  }catch(e){return false;}
}

document.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if(k==="arrowup"||k==="w"){e.preventDefault();move(0,-1);}
  if(k==="arrowdown"||k==="s"){e.preventDefault();move(0,1);}
  if(k==="arrowleft"||k==="a"){e.preventDefault();move(-1,0);}
  if(k==="arrowright"||k==="d"){e.preventDefault();move(1,0);}
  if(k===" "||k==="enter"){e.preventDefault();interact();}
});
document.querySelectorAll("[data-move]").forEach(b=>b.addEventListener("click",()=>{
  const d=b.dataset.move;move(d==="left"?-1:d==="right"?1:0,d==="up"?-1:d==="down"?1:0);
}));
$("talkBtn").onclick=interact;
document.querySelectorAll("[data-menu]").forEach(b=>b.onclick=()=>openModal(b.dataset.menu));
document.querySelectorAll("[data-command]").forEach(b=>b.onclick=()=>playerCommand(b.dataset.command));
$("newGameBtn").onclick=startGame;
$("continueBtn").onclick=()=>{if(!loadGame())alert("セーブデータがありません");};
$("closeModal").onclick=()=>$("modal").classList.add("hidden");
render();
