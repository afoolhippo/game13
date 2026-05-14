// game.js

const symbols = ["ジャニー", "メリー", "ジュリー"];

const reel1 = document.getElementById("reel1");
const reel2 = document.getElementById("reel2");
const reel3 = document.getElementById("reel3");

const spinBtn = document.getElementById("spinBtn");
const startBtn = document.getElementById("startBtn");
const titleImage = document.getElementById("titleImage");
const backTitleBtn = document.getElementById("backTitleBtn");

const retryBtn = document.getElementById("retryBtn");
const shareBtn = document.getElementById("shareBtn");
const homeBtn = document.getElementById("homeBtn");

const titleScreen = document.getElementById("titleScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");

const timerEl = document.getElementById("timer");
const scoreEl = document.getElementById("score");

const finalScore = document.getElementById("finalScore");
const scoreSummary = document.getElementById("scoreSummary");
const rankEl = document.getElementById("rank");
const rankStars = document.getElementById("rankStars");

const comboText = document.getElementById("comboText");

const bonusFlash = document.getElementById("bonusFlash");
const movingBg = document.getElementById("movingBg");

const verseBgm = document.getElementById("verseBgm");
const chorusBgm = document.getElementById("chorusBgm");

const comboSe = document.getElementById("comboSe");
const bonusSe = document.getElementById("bonusSe");
const badSe = document.getElementById("badSe");

const GAME_URL = "https://afoolhippo.github.io/game13/";
const HOME_URL = "https://afoolhippo.github.io/home/?skipTitle=1";

let score = 0;
let time = 90;
let spinning = false;
let timerId = null;

let spinsSinceBonus = 0;

let bgAnimId = null;
let bgObjects = [];
let bonusMode = false;

let finalRank = "LUCKY";
let finalStars = "☆☆★";

function createReel(reel){
  reel.innerHTML = "";

  for(let i = 0; i < 90; i++){
    const div = document.createElement("div");
    div.className = "symbol";
    div.textContent = symbols[i % symbols.length];
    reel.appendChild(div);
  }
}

createReel(reel1);
createReel(reel2);
createReel(reel3);
createMovingBg();

startBtn.addEventListener("click", startGame);
titleImage.addEventListener("click", startGame);
spinBtn.addEventListener("click", spin);
backTitleBtn.addEventListener("click", backToTitle);
retryBtn.addEventListener("click", backToTitle);
homeBtn.addEventListener("click", ()=>{
  location.href = HOME_URL;
});
shareBtn.addEventListener("click", shareResult);

function startGame(){
  titleScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  gameScreen.classList.add("active");

  score = 0;
  time = 90;
  spinning = false;
  spinsSinceBonus = 0;
  bonusMode = false;

  scoreEl.textContent = score;
  timerEl.textContent = time;

  clearHits();
  comboText.classList.remove("show");
  comboText.textContent = "";

  verseBgm.pause();
  chorusBgm.pause();

  verseBgm.currentTime = 0;
  chorusBgm.currentTime = 0;

  verseBgm.volume = 0.55;
  verseBgm.play();

  startMovingBg();

  if(timerId){
    clearInterval(timerId);
  }

  timerId = setInterval(()=>{
    time--;
    timerEl.textContent = time;

    if(time <= 0){
      clearInterval(timerId);
      endGame();
    }
  },1000);
}

function backToTitle(){
  if(timerId){
    clearInterval(timerId);
  }

  spinning = false;

  stopAllAudio();
  removeBonusImages();
  stopMovingBg();

  gameScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  titleScreen.classList.add("active");
}

function stopAllAudio(){
  verseBgm.pause();
  chorusBgm.pause();
  comboSe.pause();
  bonusSe.pause();
  badSe.pause();

  verseBgm.currentTime = 0;
  chorusBgm.currentTime = 0;
  comboSe.currentTime = 0;
  bonusSe.currentTime = 0;
  badSe.currentTime = 0;
}

function spin(){
  if(spinning || time <= 0){
    return;
  }

  spinning = true;
  spinBtn.disabled = true;

  clearHits();

  spinsSinceBonus++;

  const result = [];
  const forceBonus = shouldForceBonus();

  spinReel(
    reel1,
    0,
    result,
    {
      forced: forceBonus ? 0 : null,
      stopTime: 450
    }
  );

  spinReel(
    reel2,
    1,
    result,
    {
      forced: forceBonus ? 1 : null,
      stopTime: 750
    }
  );

  setTimeout(()=>{

    const isReach =
      result[0] === 0 &&
      result[1] === 1;

    if(isReach){

      showCombo("＼ リーチ！ ／", 9999);

      spinReel(
        reel3,
        2,
        result,
        {
          forced: forceBonus ? 2 : null,
          stopTime: 4300,
          slowStop:true
        }
      );

      setTimeout(()=>{

        comboText.classList.remove("show");
        comboText.textContent = "";

        setTimeout(()=>{

          spinning = false;
          spinBtn.disabled = false;

          checkResult(result, true);

        },320);

      },5200);

    }else{

      spinReel(
        reel3,
        2,
        result,
        {
          stopTime: 1050
        }
      );

      setTimeout(()=>{

        spinning = false;
        spinBtn.disabled = false;

        checkResult(result, false);

      },1400);
    }

  },900);
}

function shouldForceBonus(){
  let chance = 0.08;

  if(spinsSinceBonus > 6){
    chance = 0.15;
  }

  if(spinsSinceBonus > 10){
    chance = 0.25;
  }

  return Math.random() < chance;
}

function spinReel(
  reel,
  index,
  resultArray,
  options = {}
){
  const forced = options.forced ?? null;
  const stopTime = options.stopTime ?? 1000;
  const slowStop = options.slowStop ?? false;

  let pos = 0;
  let speed = slowStop ? 52 : 26;

  const interval = setInterval(()=>{

    pos += speed;

    reel.style.transition = "none";
    reel.style.transform = `translateY(-${pos}px)`;

    if(pos >= 2700){
      pos = 0;
    }

    if(slowStop){
      speed = Math.max(
        1.2,
        speed * 0.988
      );
    }

  },18);

  setTimeout(()=>{

    clearInterval(interval);

    const r =
      forced !== null
        ? forced
        : Math.floor(Math.random() * 3);

    resultArray[index] = r;

    stopReelAt(reel, r, slowStop);

  },stopTime);
}

function stopReelAt(reel, r, slow=false){
  const centerIndex = 45 + r;
  const finalPos = centerIndex * 60 - 60;

  reel.dataset.centerIndex = centerIndex;

  reel.style.transition = slow
    ? "transform 1.4s cubic-bezier(0.08,0.82,0.12,1)"
    : "transform 0.18s ease-out";

  reel.style.transform = `translateY(-${finalPos}px)`;

  setTimeout(()=>{
    reel.style.transition = "none";
  },slow ? 1500 : 220);
}

function checkResult(
  result,
  fromReach=false
){
  const names = result.map(r => symbols[r]);

  let add = 0;

  const isBonus =
    names[0] === "ジャニー" &&
    names[1] === "メリー" &&
    names[2] === "ジュリー";

  const allSame =
    names[0] === names[1] &&
    names[1] === names[2];

  const twoSame =
    names[0] === names[1] ||
    names[1] === names[2] ||
    names[0] === names[2];

  if(isBonus){

    spinsSinceBonus = 0;
    add = 300;

    bonusSe.currentTime = 0;
    bonusSe.play();

    showCombo("＼ 成功！！ ／");

    setTimeout(()=>{
      highlightByReel([0,1,2]);
    },420);

    setTimeout(()=>{
      bonus();
    },1100);

  }else if(
    fromReach &&
    names[0] === "ジャニー" &&
    names[1] === "メリー"
  ){

    add = 10;

    badSe.currentTime = 0;
    badSe.play();

    showCombo("＼ 失敗… ／");

    setTimeout(()=>{
      highlightByReel([0,1]);
    },420);

  }else if(allSame){

    add = 120;

    comboSe.currentTime = 0;
    comboSe.play();

    showCombo("＼ 3コンボ！！ ／");

    setTimeout(()=>{
      highlightByReel([0,1,2]);
    },240);

  }else if(twoSame){

    add = 40;

    comboSe.currentTime = 0;
    comboSe.play();

    showCombo("＼ 2コンボ！ ／");

    setTimeout(()=>{

      if(names[0] === names[1]){
        highlightByReel([0,1]);
      }else if(names[1] === names[2]){
        highlightByReel([1,2]);
      }else if(names[0] === names[2]){
        highlightByReel([0,2]);
      }

    },240);

  }else{

    add = 10;
  }

  score += add;
  scoreEl.textContent = score;
}

function highlightByReel(reelIndexes){
  const reels = [reel1, reel2, reel3];

  reelIndexes.forEach(i=>{
    const reel = reels[i];
    const centerIndex = Number(reel.dataset.centerIndex);
    const target = reel.querySelectorAll(".symbol")[centerIndex];

    if(target){
      target.classList.add("hit");
    }
  });
}

function showCombo(
  text,
  duration = 900
){
  comboText.textContent = text;
  comboText.classList.add("show");

  if(duration !== 9999){
    setTimeout(()=>{
      comboText.classList.remove("show");
    },duration);
  }
}

function clearHits(){
  document
    .querySelectorAll(".symbol")
    .forEach(el=>{
      el.classList.remove("hit");
    });
}

function bonus(){
  bonusMode = true;

  bonusFlash.style.display = "flex";

  const bonusText = bonusFlash.querySelector(".bonusMain");
  bonusText.style.animation = "none";
  bonusText.offsetHeight;
  bonusText.style.animation = "";

  document
    .querySelectorAll(".bgSymbol")
    .forEach(el=>{
      el.classList.add("bonus");
    });

  addBonusImages();

  verseBgm.pause();
  verseBgm.currentTime = 0;

  chorusBgm.pause();
  chorusBgm.currentTime = 0;
  chorusBgm.volume = 0.9;
  chorusBgm.play();

  setTimeout(()=>{
    bonusFlash.style.display = "none";
  },2200);

  chorusBgm.onended = ()=>{
    chorusBgm.pause();
    chorusBgm.currentTime = 0;

    bonusMode = false;

    document
      .querySelectorAll(".bgSymbol")
      .forEach(el=>{
        el.classList.remove("bonus");
      });

    removeBonusImages();

    if(time > 0 && gameScreen.classList.contains("active")){
      verseBgm.currentTime = 0;
      verseBgm.volume = 0.55;
      verseBgm.play();
    }
  };
}

function createMovingBg(){
  const chars = ["★","☆","＊","※","◇","◆"];

  movingBg.innerHTML = "";
  bgObjects = [];

  for(let i = 0; i < 18; i++){
    const el = document.createElement("div");

    el.className = "bgSymbol";
    el.textContent =
      chars[
        Math.floor(Math.random() * chars.length)
      ];

    movingBg.appendChild(el);

    bgObjects.push({
      el,
      x:Math.random() * 420,
      y:Math.random() * 760,
      vx:-5 + Math.random() * 10,
      vy:-5 + Math.random() * 10,
      size:24 + Math.random() * 28,
      isImage:false
    });
  }
}

function addBonusImages(){
  const files = [
    "janny.png",
    "merry.png",
    "jurry.png"
  ];

  files.forEach(src=>{
    const img = document.createElement("img");

    img.src = src;
    img.className = "bgImage bonusImage";

    movingBg.appendChild(img);

    bgObjects.push({
      el:img,
      x:Math.random() * 320,
      y:Math.random() * 540,
      vx:-7 + Math.random() * 14,
      vy:-7 + Math.random() * 14,
      size:92,
      isImage:true
    });
  });
}

function removeBonusImages(){
  bgObjects = bgObjects.filter(obj=>{
    if(obj.isImage){
      obj.el.remove();
      return false;
    }

    return true;
  });
}

function startMovingBg(){
  if(bgAnimId){
    cancelAnimationFrame(bgAnimId);
  }

  function animate(){
    const rect = movingBg.getBoundingClientRect();

    bgObjects.forEach(obj=>{
      obj.x += obj.vx;
      obj.y += obj.vy;

      const size =
        obj.isImage
          ? obj.size
          : 40;

      if(
        obj.x <= 0 ||
        obj.x >= rect.width - size
      ){
        obj.vx *= -1;
      }

      if(
        obj.y <= 0 ||
        obj.y >= rect.height - size
      ){
        obj.vy *= -1;
      }

      if(obj.isImage){
        obj.el.style.transform =
          `translate(${obj.x}px, ${obj.y}px)`;
      }else{
        obj.el.style.fontSize = `${obj.size}px`;
        obj.el.style.transform =
          `translate(${obj.x}px, ${obj.y}px)`;
      }
    });

    bgAnimId = requestAnimationFrame(animate);
  }

  animate();
}

function stopMovingBg(){
  if(bgAnimId){
    cancelAnimationFrame(bgAnimId);
    bgAnimId = null;
  }
}

// endGame() をこの内容に差し替え

function endGame(){
  stopMovingBg();
  stopAllAudio();

  chorusBgm.onended = null;

  bonusFlash.style.display = "none";
  bonusMode = false;
  removeBonusImages();

  gameScreen.classList.remove("active");
  resultScreen.classList.add("active");

  finalScore.textContent = score;
  scoreSummary.textContent = `スコア ${score}`;

  if(score >= 1800){
    finalRank = "JACKPOT";
    finalStars = "★★★";
  }else if(score >= 1000){
    finalRank = "FEVER";
    finalStars = "☆★★";
  }else{
    finalRank = "LUCKY";
    finalStars = "☆☆★";
  }

  rankEl.textContent = finalRank;
  rankStars.textContent = finalStars;
}


function shareResult(){
  const text =
`ジャニー、メリー、ジュリーが揃うのか！？🎰✨
${finalRank} ${finalStars}
スコア ${score}

無料ブラウザゲーム
「ジャニー メリー ジュリー」
${GAME_URL}
#ジャニーメリージュリー #カバゲーセン`;

  const url =
    "https://twitter.com/intent/tweet?text=" +
    encodeURIComponent(text);

  window.open(url, "_blank");
}