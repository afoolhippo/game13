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
const registerBtn = document.getElementById("registerBtn");
const homeBtn = document.getElementById("homeBtn");
const resultButtons = document.getElementById("resultButtons");

const titleScreen = document.getElementById("titleScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");

const timerEl = document.getElementById("timer");
const scoreEl = document.getElementById("score");

const finalScore = document.getElementById("finalScore");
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

const GAME_ID = "game13";
const GAME_TITLE = "ジャニー メリー ジュリー";

const GAME_URL =
  "https://afoolhippo.github.io/game13/";

const HOME_URL =
  "https://afoolhippo.github.io/home/?skipTitle=1";

const SUPABASE_URL =
  "https://gmncxnybsovlallxgnkd.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_ly3h5OhL8HDSHhYdmJq_Fw_9pG3mhla";

const kabaDb = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

let score = 0;
let time = 90;
let spinning = false;

let timerId = null;
let resultButtonTimerId = null;

let spinsSinceBonus = 0;

let bgAnimId = null;
let bgObjects = [];
let bonusMode = false;

let finalRank = "LUCKY";
let finalStars = "☆☆★";

let scoreRegistered = false;
let gameEnded = false;

const pendingTimeouts = [];


/* =========================
   初期設定
========================= */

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
shareBtn.addEventListener("click", shareResult);
registerBtn.addEventListener("click", registerScore);

homeBtn.addEventListener("click", ()=>{
  location.href = HOME_URL;
});


/* =========================
   タイマー補助
========================= */

function addTimeout(callback, delay){
  const id = setTimeout(()=>{
    const index = pendingTimeouts.indexOf(id);

    if(index !== -1){
      pendingTimeouts.splice(index, 1);
    }

    callback();
  }, delay);

  pendingTimeouts.push(id);

  return id;
}

function clearPendingTimeouts(){
  pendingTimeouts.forEach(id=>{
    clearTimeout(id);
  });

  pendingTimeouts.length = 0;
}


/* =========================
   ゲーム開始
========================= */

function startGame(){
  clearPendingTimeouts();

  if(timerId){
    clearInterval(timerId);
    timerId = null;
  }

  if(resultButtonTimerId){
    clearTimeout(resultButtonTimerId);
    resultButtonTimerId = null;
  }

  stopAllAudio();
  removeBonusImages();

  titleScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  gameScreen.classList.add("active");

  score = 0;
  time = 90;

  spinning = false;
  gameEnded = false;

  spinsSinceBonus = 0;
  bonusMode = false;

  scoreRegistered = false;

  scoreEl.textContent = score;
  timerEl.textContent = time;

  spinBtn.disabled = false;

  registerBtn.disabled = false;
  registerBtn.textContent = "記録を登録";

  resultButtons.classList.add("hidden");

  bonusFlash.style.display = "none";

  document
    .querySelectorAll(".bgSymbol")
    .forEach(el=>{
      el.classList.remove("bonus");
    });

  clearHits();

  comboText.classList.remove("show");
  comboText.textContent = "";

  resetReels();

  verseBgm.volume = 0.55;

  const playPromise = verseBgm.play();

  if(playPromise !== undefined){
    playPromise.catch(error=>{
      console.log("BGMの再生を開始できませんでした", error);
    });
  }

  startMovingBg();

  timerId = setInterval(()=>{
    time--;

    if(time < 0){
      time = 0;
    }

    timerEl.textContent = time;

    if(time <= 0){
      clearInterval(timerId);
      timerId = null;

      endGame();
    }
  }, 1000);
}


/* =========================
   タイトルへ戻る
========================= */

function backToTitle(){
  clearPendingTimeouts();

  if(timerId){
    clearInterval(timerId);
    timerId = null;
  }

  if(resultButtonTimerId){
    clearTimeout(resultButtonTimerId);
    resultButtonTimerId = null;
  }

  spinning = false;
  gameEnded = false;
  bonusMode = false;

  stopAllAudio();
  removeBonusImages();
  stopMovingBg();

  bonusFlash.style.display = "none";

  document
    .querySelectorAll(".bgSymbol")
    .forEach(el=>{
      el.classList.remove("bonus");
    });

  resultButtons.classList.add("hidden");

  scoreRegistered = false;

  registerBtn.disabled = false;
  registerBtn.textContent = "記録を登録";

  spinBtn.disabled = false;

  gameScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  titleScreen.classList.add("active");
}


/* =========================
   音声停止
========================= */

function stopAllAudio(){
  chorusBgm.onended = null;

  const audioList = [
    verseBgm,
    chorusBgm,
    comboSe,
    bonusSe,
    badSe
  ];

  audioList.forEach(audio=>{
    audio.pause();

    try{
      audio.currentTime = 0;
    }catch(error){
      console.log("音声位置を初期化できませんでした", error);
    }
  });
}


/* =========================
   スロット回転
========================= */

function spin(){
  if(
    spinning ||
    time <= 0 ||
    gameEnded
  ){
    return;
  }

  spinning = true;
  spinBtn.disabled = true;

  clearHits();

  comboText.classList.remove("show");
  comboText.textContent = "";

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

  addTimeout(()=>{

    if(gameEnded){
      return;
    }

    const isReach =
      result[0] === 0 &&
      result[1] === 1;

    if(isReach){

      showCombo(
        "＼ リーチ！ ／",
        9999
      );

      spinReel(
        reel3,
        2,
        result,
        {
          forced: forceBonus ? 2 : null,
          stopTime: 4300,
          slowStop: true
        }
      );

      addTimeout(()=>{

        if(gameEnded){
          return;
        }

        comboText.classList.remove("show");
        comboText.textContent = "";

        addTimeout(()=>{

          if(gameEnded){
            return;
          }

          spinning = false;
          spinBtn.disabled = false;

          checkResult(
            result,
            true
          );

        }, 320);

      }, 5200);

    }else{

      spinReel(
        reel3,
        2,
        result,
        {
          stopTime: 1050
        }
      );

      addTimeout(()=>{

        if(gameEnded){
          return;
        }

        spinning = false;
        spinBtn.disabled = false;

        checkResult(
          result,
          false
        );

      }, 1400);
    }

  }, 900);
}


/* =========================
   ボーナス抽選
========================= */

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


/* =========================
   リール処理
========================= */

function spinReel(
  reel,
  index,
  resultArray,
  options = {}
){
  const forced =
    options.forced ?? null;

  const stopTime =
    options.stopTime ?? 1000;

  const slowStop =
    options.slowStop ?? false;

  let pos = 0;
  let speed = slowStop ? 52 : 26;

  const interval = setInterval(()=>{

    if(gameEnded){
      clearInterval(interval);
      return;
    }

    pos += speed;

    reel.style.transition = "none";
    reel.style.transform =
      `translateY(-${pos}px)`;

    if(pos >= 2700){
      pos = 0;
    }

    if(slowStop){
      speed = Math.max(
        1.2,
        speed * 0.988
      );
    }

  }, 18);

  addTimeout(()=>{

    clearInterval(interval);

    if(gameEnded){
      return;
    }

    const result =
      forced !== null
        ? forced
        : Math.floor(Math.random() * 3);

    resultArray[index] = result;

    stopReelAt(
      reel,
      result,
      slowStop
    );

  }, stopTime);
}

function stopReelAt(
  reel,
  result,
  slow = false
){
  const centerIndex =
    45 + result;

  const finalPos =
    centerIndex * 60 - 60;

  reel.dataset.centerIndex =
    centerIndex;

  reel.style.transition = slow
    ? "transform 1.4s cubic-bezier(0.08,0.82,0.12,1)"
    : "transform 0.18s ease-out";

  reel.style.transform =
    `translateY(-${finalPos}px)`;

  addTimeout(()=>{

    if(!gameEnded){
      reel.style.transition = "none";
    }

  }, slow ? 1500 : 220);
}

function resetReels(){
  [reel1, reel2, reel3].forEach((reel, index)=>{
    const centerIndex = 45 + index;
    const finalPos = centerIndex * 60 - 60;

    reel.dataset.centerIndex = centerIndex;
    reel.style.transition = "none";
    reel.style.transform =
      `translateY(-${finalPos}px)`;
  });
}


/* =========================
   結果判定
========================= */

function checkResult(
  result,
  fromReach = false
){
  if(gameEnded){
    return;
  }

  const names =
    result.map(index=>symbols[index]);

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

    playSe(bonusSe);

    showCombo(
      "＼ 成功！！ ／"
    );

    addTimeout(()=>{

      if(!gameEnded){
        highlightByReel([0, 1, 2]);
      }

    }, 420);

    addTimeout(()=>{

      if(!gameEnded){
        bonus();
      }

    }, 1100);

  }else if(
    fromReach &&
    names[0] === "ジャニー" &&
    names[1] === "メリー"
  ){

    add = 10;

    playSe(badSe);

    showCombo(
      "＼ 失敗… ／"
    );

    addTimeout(()=>{

      if(!gameEnded){
        highlightByReel([0, 1]);
      }

    }, 420);

  }else if(allSame){

    add = 120;

    playSe(comboSe);

    showCombo(
      "＼ 3コンボ！！ ／"
    );

    addTimeout(()=>{

      if(!gameEnded){
        highlightByReel([0, 1, 2]);
      }

    }, 240);

  }else if(twoSame){

    add = 40;

    playSe(comboSe);

    showCombo(
      "＼ 2コンボ！ ／"
    );

    addTimeout(()=>{

      if(gameEnded){
        return;
      }

      if(names[0] === names[1]){
        highlightByReel([0, 1]);
      }else if(names[1] === names[2]){
        highlightByReel([1, 2]);
      }else if(names[0] === names[2]){
        highlightByReel([0, 2]);
      }

    }, 240);

  }else{

    add = 10;
  }

  score += add;
  scoreEl.textContent = score;
}

function playSe(audio){
  audio.pause();
  audio.currentTime = 0;

  const playPromise = audio.play();

  if(playPromise !== undefined){
    playPromise.catch(error=>{
      console.log("効果音を再生できませんでした", error);
    });
  }
}


/* =========================
   強調表示
========================= */

function highlightByReel(reelIndexes){
  const reels = [
    reel1,
    reel2,
    reel3
  ];

  reelIndexes.forEach(index=>{
    const reel = reels[index];

    const centerIndex =
      Number(reel.dataset.centerIndex);

    const target =
      reel.querySelectorAll(".symbol")[centerIndex];

    if(target){
      target.classList.add("hit");
    }
  });
}

function clearHits(){
  document
    .querySelectorAll(".symbol")
    .forEach(element=>{
      element.classList.remove("hit");
    });
}


/* =========================
   メッセージ
========================= */

function showCombo(
  text,
  duration = 900
){
  comboText.textContent = text;
  comboText.classList.add("show");

  if(duration !== 9999){

    addTimeout(()=>{

      if(!gameEnded){
        comboText.classList.remove("show");
      }

    }, duration);
  }
}


/* =========================
   ボーナス演出
========================= */

function bonus(){
  if(gameEnded){
    return;
  }

  bonusMode = true;

  bonusFlash.style.display = "flex";

  const bonusText =
    bonusFlash.querySelector(".bonusMain");

  bonusText.style.animation = "none";
  bonusText.offsetHeight;
  bonusText.style.animation = "";

  document
    .querySelectorAll(".bgSymbol")
    .forEach(element=>{
      element.classList.add("bonus");
    });

  removeBonusImages();
  addBonusImages();

  verseBgm.pause();
  verseBgm.currentTime = 0;

  chorusBgm.pause();
  chorusBgm.currentTime = 0;
  chorusBgm.volume = 0.9;

  const playPromise =
    chorusBgm.play();

  if(playPromise !== undefined){
    playPromise.catch(error=>{
      console.log("サビBGMを再生できませんでした", error);
    });
  }

  addTimeout(()=>{

    if(!gameEnded){
      bonusFlash.style.display = "none";
    }

  }, 2200);

  chorusBgm.onended = ()=>{

    chorusBgm.pause();
    chorusBgm.currentTime = 0;

    bonusMode = false;

    document
      .querySelectorAll(".bgSymbol")
      .forEach(element=>{
        element.classList.remove("bonus");
      });

    removeBonusImages();

    if(
      time > 0 &&
      !gameEnded &&
      gameScreen.classList.contains("active")
    ){
      verseBgm.currentTime = 0;
      verseBgm.volume = 0.55;

      const versePromise =
        verseBgm.play();

      if(versePromise !== undefined){
        versePromise.catch(error=>{
          console.log("通常BGMを再開できませんでした", error);
        });
      }
    }
  };
}


/* =========================
   背景アニメーション
========================= */

function createMovingBg(){
  const chars = [
    "★",
    "☆",
    "＊",
    "※",
    "◇",
    "◆"
  ];

  movingBg.innerHTML = "";
  bgObjects = [];

  for(let i = 0; i < 18; i++){
    const element =
      document.createElement("div");

    element.className = "bgSymbol";

    element.textContent =
      chars[
        Math.floor(
          Math.random() * chars.length
        )
      ];

    movingBg.appendChild(element);

    bgObjects.push({
      el: element,
      x: Math.random() * 420,
      y: Math.random() * 760,
      vx: -5 + Math.random() * 10,
      vy: -5 + Math.random() * 10,
      size: 24 + Math.random() * 28,
      isImage: false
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
    const image =
      document.createElement("img");

    image.src = src;
    image.className =
      "bgImage bonusImage";

    movingBg.appendChild(image);

    bgObjects.push({
      el: image,
      x: Math.random() * 320,
      y: Math.random() * 540,
      vx: -7 + Math.random() * 14,
      vy: -7 + Math.random() * 14,
      size: 92,
      isImage: true
    });
  });
}

function removeBonusImages(){
  bgObjects = bgObjects.filter(object=>{

    if(object.isImage){
      object.el.remove();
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
    const rect =
      movingBg.getBoundingClientRect();

    bgObjects.forEach(object=>{
      object.x += object.vx;
      object.y += object.vy;

      const size =
        object.isImage
          ? object.size
          : 40;

      if(
        object.x <= 0 ||
        object.x >= rect.width - size
      ){
        object.vx *= -1;

        object.x = Math.max(
          0,
          Math.min(
            object.x,
            rect.width - size
          )
        );
      }

      if(
        object.y <= 0 ||
        object.y >= rect.height - size
      ){
        object.vy *= -1;

        object.y = Math.max(
          0,
          Math.min(
            object.y,
            rect.height - size
          )
        );
      }

      if(object.isImage){

        object.el.style.transform =
          `translate(${object.x}px, ${object.y}px)`;

      }else{

        object.el.style.fontSize =
          `${object.size}px`;

        object.el.style.transform =
          `translate(${object.x}px, ${object.y}px)`;
      }
    });

    bgAnimId =
      requestAnimationFrame(animate);
  }

  animate();
}

function stopMovingBg(){
  if(bgAnimId){
    cancelAnimationFrame(bgAnimId);
    bgAnimId = null;
  }
}


/* =========================
   結果画面
========================= */

function endGame(){
  if(gameEnded){
    return;
  }

  gameEnded = true;
  spinning = false;

  clearPendingTimeouts();

  if(timerId){
    clearInterval(timerId);
    timerId = null;
  }

  spinBtn.disabled = true;

  stopMovingBg();
  stopAllAudio();

  bonusFlash.style.display = "none";
  bonusMode = false;

  removeBonusImages();

  document
    .querySelectorAll(".bgSymbol")
    .forEach(element=>{
      element.classList.remove("bonus");
    });

  comboText.classList.remove("show");
  comboText.textContent = "";

  clearHits();

  gameScreen.classList.remove("active");
  titleScreen.classList.remove("active");
  resultScreen.classList.add("active");

  finalScore.textContent = score;

  if(score >= 1700){

    finalRank = "JACKPOT";
    finalStars = "★★★";

  }else if(score >= 900){

    finalRank = "FEVER";
    finalStars = "☆★★";

  }else{

    finalRank = "LUCKY";
    finalStars = "☆☆★";
  }

  rankEl.textContent = finalRank;
  rankStars.textContent = finalStars;

  showResultButtonsLater();
}


/* =========================
   結果ボタン遅延表示
========================= */

function showResultButtonsLater(){
  if(resultButtonTimerId){
    clearTimeout(resultButtonTimerId);
  }

  resultButtons.classList.add("hidden");

  resultButtonTimerId = setTimeout(()=>{

    if(resultScreen.classList.contains("active")){
      resultButtons.classList.remove("hidden");
    }

    resultButtonTimerId = null;

  }, 1500);
}


/* =========================
   記録登録
========================= */

async function registerScore(){
  if(scoreRegistered){
    alert("この記録は登録済みです");
    return;
  }

  const input = prompt(
    "ニックネームを入力してね",
    "匿名カバ"
  );

  if(input === null){
    return;
  }

  const nickname = input.trim();

  if(!nickname){
    alert("ニックネームを入力してください");
    return;
  }

  registerBtn.disabled = true;
  registerBtn.textContent = "登録中...";

  try{
    const { error } = await kabaDb
      .from("kaba_scores")
      .insert({
        game_id: GAME_ID,
        game_title: GAME_TITLE,
        nickname: nickname,
        rank_title: finalRank,
        score: score
      });

    if(error){
      throw error;
    }

    scoreRegistered = true;

    registerBtn.disabled = true;
    registerBtn.textContent = "登録済み";

    alert("記録を登録しました！");

  }catch(error){

    console.error(
      "記録登録エラー:",
      error
    );

    scoreRegistered = false;

    registerBtn.disabled = false;
    registerBtn.textContent = "記録を登録";

    alert("登録に失敗しました");
  }
}


/* =========================
   Xシェア
========================= */

function shareResult(){
  const text =
`ジャニー、メリー、ジュリーが揃うのか！？🎰✨

${finalRank} ${finalStars}
スコア ${score}

無料ブラウザゲーム
「ジャニー メリー ジュリー」
${GAME_URL}

#ジャニーメリージュリー
#カバゲーセン`;

  const shareUrl =
    "https://twitter.com/intent/tweet?text=" +
    encodeURIComponent(text);

  window.open(
    shareUrl,
    "_blank",
    "noopener,noreferrer"
  );
}