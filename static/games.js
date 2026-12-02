let activeCleanup = null;

function openGame(slug, title) {
  if (typeof activeCleanup === "function") {
    activeCleanup();
    activeCleanup = null;
  }
  document.getElementById("gameModalTitle").textContent = title;
  document.getElementById("gameModal").classList.add("open");
  const stage = document.getElementById("gameStage");
  stage.innerHTML = "";

  const runners = {
    "tic-tac-toe": renderTicTacToe,
    "snake": renderSnake,
    "rock-paper-scissors": renderRPS,
    "memory-flip": renderMemoryFlip,
    "minesweeper": renderMinesweeper,
    "connect-four": renderConnectFour,
    "simon-says": renderSimonSays,
    "whack-a-mole": renderWhackAMole,
    "hangman": renderHangman,
    "game-2048": render2048,
  };

  (runners[slug] || renderTicTacToe)(stage, slug, title);
}

document.getElementById("closeGameModal").addEventListener("click", () => {
  if (typeof activeCleanup === "function") {
    activeCleanup();
    activeCleanup = null;
  }
  document.getElementById("gameModal").classList.remove("open");
});

// 1. Tic-Tac-Toe
function renderTicTacToe(stage, slug, title) {
  let board = Array(9).fill(null);
  let status = "Your turn (X) — Get 3 in a row!";
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const checkWinner = (b) => {
    for (const [a,c,d] of lines) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return b.every(Boolean) ? "Draw" : null;
  };
  const paint = () => {
    stage.innerHTML = `<p style="text-align:center;font-weight:800;color:#334155;">${status}</p>
      <div class="ttt-board">${board.map((v,i)=>`<button class="ttt-cell" style="color:${v==='O'?'#0284c7':'#ff5e7e'}" onclick="tttMove(${i})">${v||""}</button>`).join("")}</div>`;
  };
  window.tttMove = (i) => {
    if (board[i] || checkWinner(board)) return;
    board[i] = "X";
    let w = checkWinner(board);
    if (!w) {
      const empty = board.map((v,idx)=>v?null:idx).filter(v=>v!==null);
      const aiIdx = empty[Math.floor(Math.random()*empty.length)];
      board[aiIdx] = "O";
      w = checkWinner(board);
    }
    if (w === "X") { status = "🎉 You Won! (+120 pts)"; recordGameScore(slug, title, 120, "Won vs AI"); }
    else if (w === "O") { status = "🤖 AI Won! (+30 pts)"; recordGameScore(slug, title, 30, "Lost to AI"); }
    else if (w === "Draw") { status = "🤝 Tie Game! (+65 pts)"; recordGameScore(slug, title, 65, "Draw"); }
    paint();
  };
  paint();
}

// 2. Snake Classic
function renderSnake(stage, slug, title) {
  stage.innerHTML = `<p style="font-size:0.9rem;color:#334155;font-weight:800;margin-bottom:0.45rem;">Use Arrow Keys to eat apples! 🍎 Apples: <strong id="snScore">0</strong></p>
    <canvas id="snCanvas" width="320" height="320" style="display:block;margin:0 auto;background:#ecfccb;border:3px solid #65a30d;border-radius:14px;"></canvas>`;
  const ctx = document.getElementById("snCanvas").getContext("2d");
  let snake = [{x:8,y:8}], dir = {x:1,y:0}, food = {x:12,y:8}, score = 0, alive = true;
  const onKey = (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
    if (e.key === "ArrowUp" && dir.y !== 1) dir = {x:0,y:-1};
    if (e.key === "ArrowDown" && dir.y !== -1) dir = {x:0,y:1};
    if (e.key === "ArrowLeft" && dir.x !== 1) dir = {x:-1,y:0};
    if (e.key === "ArrowRight" && dir.x !== -1) dir = {x:1,y:0};
  };
  window.addEventListener("keydown", onKey);
  const timer = setInterval(() => {
    if (!alive) return;
    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
    if (head.x < 0 || head.y < 0 || head.x >= 20 || head.y >= 20 || snake.some(s=>s.x===head.x&&s.y===head.y)) {
      alive = false; clearInterval(timer);
      recordGameScore(slug, title, Math.max(25, score * 20), score >= 5 ? `Won (${score} apples)` : `Game Over (${score} apples)`);
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score++; document.getElementById("snScore").textContent = score;
      food = {x: Math.floor(Math.random()*20), y: Math.floor(Math.random()*20)};
    } else snake.pop();
    ctx.fillStyle = "#ecfccb"; ctx.fillRect(0,0,320,320);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(food.x*16, food.y*16, 14, 14);
    ctx.fillStyle = "#16a34a"; snake.forEach(s=>ctx.fillRect(s.x*16, s.y*16, 14, 14));
  }, 130);
  activeCleanup = () => { clearInterval(timer); window.removeEventListener("keydown", onKey); };
}

// 3. Rock Paper Scissors
function renderRPS(stage, slug, title) {
  let pts = 0, rounds = 0;
  const choices = [
    { name: "Rock", icon: "✊" },
    { name: "Paper", icon: "✋" },
    { name: "Scissors", icon: "✌️" }
  ];
  const paint = (msg = "Pick your move (Best of 5)") => {
    stage.innerHTML = `<p style="font-weight:800;margin-bottom:0.75rem;color:#334155;">${msg} · Points: ${pts}</p>
      <div style="display:flex;gap:0.65rem;flex-wrap:wrap;justify-content:center;">
        ${choices.map(c=>`<button class="btn btn-sky" onclick="rpsPlay('${c.name}')">${c.icon} ${c.name}</button>`).join("")}
      </div>`;
  };
  window.rpsPlay = (u) => {
    if (rounds >= 5) return;
    const ai = choices[Math.floor(Math.random()*3)].name;
    rounds++;
    let outcome = "Draw";
    if ((u==="Rock"&&ai==="Scissors")||(u==="Paper"&&ai==="Rock")||(u==="Scissors"&&ai==="Paper")) { pts += 30; outcome = "Win"; }
    else if (u !== ai) { pts += 5; outcome = "Loss"; }
    else pts += 15;
    if (rounds === 5) {
      recordGameScore(slug, title, pts, pts >= 80 ? `Won (${pts} pts)` : `Completed (${pts} pts)`);
      paint(`🎉 Finished 5 rounds! Final score: ${pts}`);
    } else paint(`You picked ${u}, AI picked ${ai} (${outcome}). Round ${rounds}/5`);
  };
  paint();
}

// 4. Memory Card Flip
function renderMemoryFlip(stage, slug, title) {
  const icons = ["🦁","🐼","🦊","🐸","🦄","🐧","🦁","🐼","🦊","🐸","🦄","🐧"].sort(()=>Math.random()-0.5);
  let open = [], matched = new Set(), moves = 0;
  const paint = () => {
    stage.innerHTML = `<p style="margin-bottom:0.6rem;font-weight:800;">Matched: <strong>${matched.size/2}/6</strong> · Moves: ${moves}</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
        ${icons.map((ic,i)=>`<button class="btn ${(open.includes(i)||matched.has(i))?'btn-mint':'btn-sky'}" style="height:60px;font-size:1.5rem;" onclick="memFlip(${i})">${(open.includes(i)||matched.has(i))?ic:"❓"}</button>`).join("")}
      </div>`;
  };
  window.memFlip = (i) => {
    if (open.length === 2 || open.includes(i) || matched.has(i)) return;
    open.push(i);
    if (open.length === 2) {
      moves++;
      if (icons[open[0]] === icons[open[1]]) {
        matched.add(open[0]); matched.add(open[1]); open = [];
        if (matched.size === icons.length) {
          const score = Math.max(60, 220 - moves * 8);
          recordGameScore(slug, title, score, `Cleared in ${moves} moves`);
        }
      } else setTimeout(() => { open = []; paint(); }, 550);
    }
    paint();
  };
  paint();
}

// 5. Minesweeper
function renderMinesweeper(stage, slug, title) {
  const size = 6, mines = new Set();
  while (mines.size < 6) mines.add(Math.floor(Math.random()*size*size));
  const revealed = new Set();
  const adj = (idx) => {
    const r = Math.floor(idx/size), c = idx%size;
    let n = 0;
    for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) {
      const nr=r+dr, nc=c+dc;
      if (nr>=0&&nr<size&&nc>=0&&nc<size&&mines.has(nr*size+nc)) n++;
    }
    return n;
  };
  const paint = (msg = "Tap safe tiles without hitting the 6 hidden bombs!") => {
    stage.innerHTML = `<p style="margin-bottom:0.6rem;font-weight:800;">${msg}</p>
      <div style="display:grid;grid-template-columns:repeat(${size},46px);gap:6px;justify-content:center;">
        ${Array.from({length:size*size},(_,i)=>{
          const rev = revealed.has(i);
          const count = adj(i);
          return `<button class="btn ${rev?"btn-white":"btn-sky"}" style="width:46px;height:46px;padding:0;border:2px solid #bae6fd;" onclick="msClick(${i})">${rev?(mines.has(i)?"💣":(count||"✨")):""}</button>`;
        }).join("")}
      </div>`;
  };
  window.msClick = (i) => {
    if (revealed.has(i)) return;
    revealed.add(i);
    if (mines.has(i)) {
      recordGameScore(slug, title, revealed.size * 10, "Hit Mine");
      paint("💥 Boom! Hit a bomb.");
    } else if (revealed.size === size*size - mines.size) {
      recordGameScore(slug, title, 180, "Board Cleared");
      paint("🎉 Cleared all safe tiles! +180 pts");
    } else paint();
  };
  paint();
}

// 6. Connect Four
function renderConnectFour(stage, slug, title) {
  const rows = 6, cols = 7;
  let grid = Array.from({length:rows},()=>Array(cols).fill(0));
  const check4 = (p) => {
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
      if (c+3<cols && [0,1,2,3].every(k=>grid[r][c+k]===p)) return true;
      if (r+3<rows && [0,1,2,3].every(k=>grid[r+k][c]===p)) return true;
      if (r+3<rows&&c+3<cols && [0,1,2,3].every(k=>grid[r+k][c+k]===p)) return true;
      if (r-3>=0&&c+3<cols && [0,1,2,3].every(k=>grid[r-k][c+k]===p)) return true;
    }
    return false;
  };
  const drop = (c, p) => {
    for (let r=rows-1;r>=0;r--) if (!grid[r][c]) { grid[r][c] = p; return true; }
    return false;
  };
  const paint = (msg = "Drop a Red coin (You vs Yellow AI)") => {
    stage.innerHTML = `<p style="text-align:center;font-weight:800;">${msg}</p>
      <div class="c4-board">${grid.map((row)=>row.map((cell,c)=>{
        const bg = cell===1?"#ff5e7e":cell===2?"#facc15":"#eff6ff";
        return `<button class="c4-cell" style="background:${bg}" onclick="c4Play(${c})"></button>`;
      }).join("")).join("")}</div>`;
  };
  window.c4Play = (c) => {
    if (!drop(c, 1)) return;
    if (check4(1)) { recordGameScore(slug, title, 150, "Won Connect Four"); return paint("🎉 You connected 4! (+150 pts)"); }
    const avail = Array.from({length:cols},(_,i)=>i).filter(col=>grid[0][col]===0);
    if (avail.length) {
      drop(avail[Math.floor(Math.random()*avail.length)], 2);
      if (check4(2)) { recordGameScore(slug, title, 35, "AI Won"); return paint("🤖 AI connected 4! (+35 pts)"); }
    }
    paint();
  };
  paint();
}

// 7. Simon Says
function renderSimonSays(stage, slug, title) {
  const colors = ["#ff5e7e","#22c55e","#38bdf8","#facc15"];
  let seq = [], step = 0, round = 0;
  const paint = (status) => {
    stage.innerHTML = `<p style="font-weight:800;margin-bottom:0.6rem;">${status} · Round: ${round}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:220px;margin:0 auto;">
        ${colors.map((col,i)=>`<button style="height:82px;border:none;border-radius:18px;background:${col};box-shadow:0 5px 0 rgba(0,0,0,0.18);cursor:pointer;" onclick="simonPress(${i})"></button>`).join("")}
      </div>
      <div style="text-align:center;margin-top:0.9rem;"><button class="btn btn-primary btn-sm" onclick="simonNext()">▶ Start / Next Pattern</button></div>`;
  };
  window.simonNext = () => {
    round++; step = 0; seq.push(Math.floor(Math.random()*4));
    paint(`Tap colors in order (${seq.length}): ${seq.map(x=>["Pink","Green","Blue","Yellow"][x]).join(" → ")}`);
  };
  window.simonPress = (i) => {
    if (!seq.length) return;
    if (seq[step] === i) {
      step++;
      if (step === seq.length) paint("🌟 Great memory! Click Start / Next Pattern.");
    } else {
      const outcome = round >= 4 ? `Won Round ${round - 1}` : `Reached Round ${round}`;
      recordGameScore(slug, title, Math.max(25, (round - 1) * 40), outcome);
      paint(`Oops! Pattern ended at Round ${round}.`);
      seq = []; round = 0;
    }
  };
  paint("Click Start / Next Pattern to begin");
}

// 8. Whack-a-Mole
function renderWhackAMole(stage, slug, title) {
  let score = 0, mole = Math.floor(Math.random()*9), left = 12;
  const paint = () => {
    stage.innerHTML = `<p style="font-weight:800;margin-bottom:0.6rem;">Score: ${score} · Time left: ${left}s</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:250px;margin:0 auto;">
        ${Array.from({length:9},(_,i)=>`<button class="btn ${i===mole?"btn-primary":"btn-mint"}" style="height:70px;font-size:1.5rem;" onclick="whackHit(${i})">${i===mole?"🐹":"🌱"}</button>`).join("")}
      </div>`;
  };
  window.whackHit = (i) => {
    if (left <= 0) return;
    if (i === mole) { score += 15; mole = Math.floor(Math.random()*9); paint(); }
  };
  paint();
  const iv = setInterval(() => {
    left--;
    mole = Math.floor(Math.random()*9);
    if (left <= 0) {
      clearInterval(iv);
      recordGameScore(slug, title, Math.max(20, score), score >= 90 ? "Won High Reflex" : "Time Up");
    }
    paint();
  }, 1000);
  activeCleanup = () => clearInterval(iv);
}

// 9. Word Hangman
function renderHangman(stage, slug, title) {
  const words = ["RAINBOW","UNICORN","ROCKET","DOLPHIN","CHAMPION","PUZZLE"];
  const target = words[Math.floor(Math.random()*words.length)];
  const guessed = new Set(); let wrong = 0;
  const paint = () => {
    const masked = target.split("").map(ch=>guessed.has(ch)?ch:"_").join(" ");
    const won = target.split("").every(ch=>guessed.has(ch));
    if (won) recordGameScore(slug, title, Math.max(50, 150 - wrong * 20), `Solved ${target}`);
    else if (wrong >= 6) recordGameScore(slug, title, 20, `Word was ${target}`);
    stage.innerHTML = `<p style="font-size:1.55rem;letter-spacing:0.22rem;text-align:center;margin:0.6rem 0;color:#0284c7;"><strong>${masked}</strong></p>
      <p style="text-align:center;color:#475569;font-weight:800;margin-bottom:0.7rem;">Wrong tries: ${wrong}/6 ${won?"— 🎉 You Guessed It!":wrong>=6?"— Out of tries!":""}</p>
      <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;">
        ${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l=>`<button class="btn btn-sky btn-sm" ${guessed.has(l)||won||wrong>=6?"disabled":""} onclick="hmGuess('${l}')">${l}</button>`).join("")}
      </div>`;
  };
  window.hmGuess = (l) => {
    guessed.add(l);
    if (!target.includes(l)) wrong++;
    paint();
  };
  paint();
}

// 10. 2048 Tile Merge
function render2048(stage, slug, title) {
  let grid = Array.from({length:4},()=>Array(4).fill(0)), score = 0;
  const spawn = () => {
    const empty = [];
    for (let r=0;r<4;r++) for (let c=0;c<4;c++) if (!grid[r][c]) empty.push([r,c]);
    if (empty.length) { const [r,c] = empty[Math.floor(Math.random()*empty.length)]; grid[r][c] = Math.random()<0.85?2:4; }
  };
  spawn(); spawn();
  const slideRow = (row) => {
    let arr = row.filter(Boolean);
    for (let i=0;i<arr.length-1;i++) {
      if (arr[i]===arr[i+1]) { arr[i]*=2; score+=arr[i]; arr[i+1]=0; i++; }
    }
    arr = arr.filter(Boolean);
    while (arr.length<4) arr.push(0);
    return arr;
  };
  const move = (dir) => {
    const prev = JSON.stringify(grid);
    if (dir === "left") grid = grid.map(slideRow);
    if (dir === "right") grid = grid.map(r=>slideRow([...r].reverse()).reverse());
    if (dir === "up") {
      for (let c=0;c<4;c++) { const col = slideRow(grid.map(r=>r[c])); for (let r=0;r<4;r++) grid[r][c]=col[r]; }
    }
    if (dir === "down") {
      for (let c=0;c<4;c++) { const col = slideRow(grid.map(r=>r[c]).reverse()).reverse(); for (let r=0;r<4;r++) grid[r][c]=col[r]; }
    }
    if (JSON.stringify(grid) !== prev) spawn();
    paint();
  };
  const onKey = (e) => {
    if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) e.preventDefault();
    if (e.key==="ArrowLeft") move("left");
    if (e.key==="ArrowRight") move("right");
    if (e.key==="ArrowUp") move("up");
    if (e.key==="ArrowDown") move("down");
  };
  window.addEventListener("keydown", onKey);
  const paint = () => {
    stage.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.55rem;">
      <span style="font-weight:800;">Score: <strong>${score}</strong> (Arrow keys or buttons)</span>
      <button class="btn btn-mint btn-sm" onclick="save2048()">💾 Save Score</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,64px);gap:7px;justify-content:center;background:#fed7aa;padding:9px;border-radius:14px;width:fit-content;margin:0 auto;">
      ${grid.flat().map(v=>`<div style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;background:${v?"#ff5e7e":"#fff7ed"};color:${v?"#fff":"#94a3b8"};border-radius:10px;font-family:'Fredoka',sans-serif;font-size:1.15rem;font-weight:700;">${v||""}</div>`).join("")}
    </div>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:0.7rem;">
      <button class="btn btn-sky btn-sm" onclick="move2048('left')">⬅️</button>
      <button class="btn btn-sky btn-sm" onclick="move2048('up')">⬆️</button>
      <button class="btn btn-sky btn-sm" onclick="move2048('down')">⬇️</button>
      <button class="btn btn-sky btn-sm" onclick="move2048('right')">➡️</button>
    </div>`;
  };
  window.move2048 = move;
  window.save2048 = () => recordGameScore(slug, title, Math.max(25, score), score >= 256 ? `Won (${score})` : `Score ${score}`);
  paint();
  activeCleanup = () => window.removeEventListener("keydown", onKey);
}
