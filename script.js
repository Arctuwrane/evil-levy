
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

// ==========================================
// 1. GAME SETUP AND RANDOM COLOR ASSIGNMENT
// ==========================================

const game = new Chess();

const playerColor = Math.random() < 0.5 ? "w" : "b";
const evilColor = playerColor === "w" ? "b" : "w";

const playerName = playerColor === "w" ? "White" : "Black";
const evilName = evilColor === "w" ? "White" : "Black";

console.log("You are:", playerName);
console.log("Evil Levy is:", evilName);

// ==========================================
// 2. ELEMENTS AND VARIABLES
// ==========================================

const board = document.getElementById("chessboard");
const statusDisplay = document.getElementById("gameStatus");
const turnDisplay = document.getElementById("turnDisplay");

let selectedSquare = null;
let legalMoves = [];
let lastMove = null;
let thinking = false;
let engineReady = false;
let engineCandidates = [];

const pieces = {
  w: {
    k: "♔", q: "♕", r: "♖",
    b: "♗", n: "♘", p: "♙"
  },
  b: {
    k: "♚", q: "♛", r: "♜",
    b: "♝", n: "♞", p: "♟"
  }
};

// ==========================================
// 3. STOCKFISH ENGINE
// ==========================================

const engine = new Worker(
  "./stockfish-19-lite-single.js"
);

engine.postMessage("uci");

engine.onmessage = (event) => {
  const line = event.data;

  if (line === "uciok") {
    engine.postMessage("setoption name Threads value 1");
    engine.postMessage("setoption name UCI_LimitStrength value true");
    engine.postMessage("setoption name UCI_Elo value 2500");
    engine.postMessage("setoption name MultiPV value 5");
    engine.postMessage("isready");
  }

  if (line === "readyok") {
    engineReady = true;

    console.log("Evil Levy's engine is ready.");

    // Evil Levy opens if he was assigned White
    if (
      game.turn() === evilColor &&
      !game.isGameOver()
    ) {
      askLevy();
    }
  }

  // Collect alternative engine moves
  if (line.startsWith("info ") && line.includes(" pv ")) {
    const match = line.match(
      /\bmultipv (\d+).*?\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/
    );

    if (match) {
      engineCandidates[Number(match[1]) - 1] = match[2];
    }
  }

  if (line.startsWith("bestmove ")) {
    const bestMove = line.split(" ")[1];

    if (bestMove && bestMove !== "(none)") {
      chooseLevyMove(bestMove);
    }

    thinking = false;
    drawBoard();
  }
};

engine.onerror = (error) => {
  console.error("Stockfish failed to load:", error);
  statusDisplay.textContent = "ENGINE ERROR - CHECK STOCKFISH FILES";
};

// ==========================================
// 4. BOARD DRAWING AND ORIENTATION
// ==========================================

function drawBoard() {
  board.innerHTML = "";

  const originalPosition = game.board();

  // Reverse board when the player is Black
  const position = playerColor === "w"
    ? originalPosition
    : originalPosition.slice().reverse().map(
        row => row.slice().reverse()
      );

  position.forEach((rank, displayRow) => {
    rank.forEach((piece, displayCol) => {

      // Convert visual coordinates to real chess coordinates
      const actualRow = playerColor === "w"
        ? displayRow
        : 7 - displayRow;

      const actualCol = playerColor === "w"
        ? displayCol
        : 7 - displayCol;

      const squareName =
        "abcdefgh"[actualCol] + (8 - actualRow);

      const square = document.createElement("div");

      square.className =
        `square ${(displayRow + displayCol) % 2 === 0
          ? "light"
          : "dark"}`;

      square.dataset.square = squareName;

      // Last move highlight
      if (
        lastMove &&
        (
          lastMove.from === squareName ||
          lastMove.to === squareName
        )
      ) {
        square.classList.add("last-move");
      }

      // Selected square
      if (selectedSquare === squareName) {
        square.classList.add("selected");
      }

      // Legal move highlights
      if (
        legalMoves.some(move => move.to === squareName)
      ) {
        square.classList.add(
          piece ? "capture-target" : "legal-target"
        );
      }

      if (piece) {
        const element = document.createElement("span");

        element.className =
          `piece ${piece.color === "w" ? "white" : "black"}`;

        element.textContent =
          pieces[piece.color][piece.type];

        square.appendChild(element);
      }

      square.addEventListener("click", () => {
        handleSquareClick(squareName);
      });

      board.appendChild(square);
    });
  });

  updateStatus();
}

// ==========================================
// 5. PLAYER MOVEMENT
// ==========================================

function handleSquareClick(square) {
  if (
    thinking ||
    game.isGameOver() ||
    game.turn() !== playerColor
  ) return;

  const piece = game.get(square);

  // Select player's own piece
  if (piece && piece.color === playerColor) {
    selectedSquare = square;

    legalMoves = game.moves({
      square,
      verbose: true
    });

    drawBoard();
    return;
  }

  // Attempt a move
  if (selectedSquare) {
    const possibleMove = legalMoves.find(
      move => move.to === square
    );

    if (possibleMove) {
      makePlayerMove(selectedSquare, square);
    } else {
      selectedSquare = null;
      legalMoves = [];
      drawBoard();
    }
  }
}

// ==========================================
// 6. PLAYER MAKES A MOVE
// ==========================================

function makePlayerMove(from, to) {
  const movingPiece = game.get(from);

  let promotion = "q";

  if (
    movingPiece &&
    movingPiece.type === "p" &&
    (to[1] === "8" || to[1] === "1")
  ) {
    const choice = prompt(
      "Promote to: q (queen), r (rook), b (bishop), n (knight)",
      "q"
    );

    if (choice === null) return;

    promotion = choice.toLowerCase();

    if (!["q", "r", "b", "n"].includes(promotion)) {
      alert("Invalid promotion choice.");
      return;
    }
  }

  try {
    const move = game.move({
      from,
      to,
      promotion
    });

    if (!move) return;

    lastMove = {
      from: move.from,
      to: move.to
    };

    selectedSquare = null;
    legalMoves = [];

    drawBoard();

    // Let Evil Levy respond
    if (!game.isGameOver()) {
      askLevy();
    }

  } catch (error) {
    console.error("Move error:", error);
  }
}

// ==========================================
// 7. EVIL LEVY THINKING
// ==========================================

function askLevy() {
  if (
    !engineReady ||
    game.isGameOver() ||
    game.turn() !== evilColor ||
    thinking
  ) return;

  thinking = true;
  engineCandidates = [];

  drawBoard();

  engine.postMessage("ucinewgame");
  engine.postMessage("position fen " + game.fen());
  engine.postMessage("go depth 18");
}

// ==========================================
// 8. EVIL LEVY'S MOVE PERSONALITY
// ==========================================

function chooseLevyMove(bestMove) {
  const roll = Math.random();

  let chosenMove = bestMove;
  let personality = "strong";

  const alternatives = engineCandidates
    .filter(Boolean)
    .filter(move => move !== bestMove);

  if (roll >= 0.97 && roll < 0.99) {

    // 2% chance of choosing a weaker alternative
    if (alternatives.length > 0) {
      chosenMove = alternatives[
        Math.floor(Math.random() * alternatives.length)
      ];

      personality = "mistake";
    }

  } else if (roll >= 0.99) {

    // 1% chance of attempting a pawn blunder
    const blunders = findPawnBlunderMoves();

    if (blunders.length > 0) {
      const selected = blunders[
        Math.floor(Math.random() * blunders.length)
      ];

      chosenMove =
        selected.from +
        selected.to +
        (selected.promotion || "");

      personality = "pawn blunder";

    } else if (alternatives.length > 0) {
      chosenMove = alternatives[alternatives.length - 1];
      personality = "mistake";
    }
  }

  const move = {
    from: chosenMove.slice(0, 2),
    to: chosenMove.slice(2, 4),
    promotion: chosenMove[4] || "q"
  };

  // Verify that the engine's move is legal
  const legal = game.moves({ verbose: true }).some(m =>
    m.from === move.from &&
    m.to === move.to &&
    (m.promotion || "") ===
      (chosenMove[4] || "")
  );

  if (!legal) {
    console.warn("Invalid engine move. Using fallback.");

    const fallback = game.moves({ verbose: true })[0];

    if (!fallback) return;

    move.from = fallback.from;
    move.to = fallback.to;
    move.promotion = fallback.promotion || "q";
  }

  const played = game.move(move);

  if (played) {
    lastMove = {
      from: played.from,
      to: played.to
    };

    console.log("Evil Levy:", personality);
    console.log("Move:", played.san);
  }

  drawBoard();
}

// ==========================================
// 9. PAWN BLUNDER DETECTION
// ==========================================

function findPawnBlunderMoves() {
  const moves = game.moves({ verbose: true });

  return moves.filter(move => {
    const testGame = new Chess(game.fen());

    testGame.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion || "q"
    });

    if (testGame.isGameOver()) return false;

    return testGame.moves({ verbose: true }).some(
      reply => reply.captured === "p"
    );
  });
}

// ==========================================
// 10. GAME STATUS
// ==========================================

function updateStatus() {
  const turn = game.turn() === "w" ? "White" : "Black";

  if (thinking) {
    statusDisplay.textContent = "EVIL LEVY IS THINKING...";
    turnDisplay.textContent = "Evil Levy's turn";
  }

  else if (game.isCheckmate()) {
    const winner = turn === "White" ? "Black" : "White";

    statusDisplay.textContent =
      `CHECKMATE! ${winner.toUpperCase()} WINS!`;

    turnDisplay.textContent = "Game over";
  }

  else if (game.isDraw()) {
    statusDisplay.textContent = "DRAW!";
    turnDisplay.textContent = "Game over";
  }

  else if (game.isCheck()) {
    statusDisplay.textContent =
      `${turn.toUpperCase()} IS IN CHECK!`;

    turnDisplay.textContent = `${turn} to move`;
  }

  else {
    statusDisplay.textContent =
      `${turn.toUpperCase()} TO MOVE`;

    turnDisplay.textContent =
      game.turn() === playerColor
        ? "Your turn"
        : "Evil Levy's turn";
  }
}

// ==========================================
// 11. UNDO
// ==========================================

document.getElementById("undoButton").addEventListener(
  "click",
  () => {
    if (thinking || game.history().length === 0) return;

    game.undo();

    // Undo Evil Levy's move too, if necessary
    while (
      game.history().length > 0 &&
      game.turn() !== playerColor
    ) {
      game.undo();
    }

    selectedSquare = null;
    legalMoves = [];
    lastMove = null;

    const history = game.history({ verbose: true });

    if (history.length > 0) {
      const previous = history[history.length - 1];

      lastMove = {
        from: previous.from,
        to: previous.to
      };
    }

    drawBoard();
  }
);

// ==========================================
// 12. RESTART
// ==========================================

document.getElementById("restartButton").addEventListener(
  "click",
  () => {
    if (thinking) return;

    game.reset();

    selectedSquare = null;
    legalMoves = [];
    lastMove = null;

    drawBoard();

    // Same colors for restart.
    // A page reload will rerandomize them.
    if (evilColor === "w") {
      askLevy();
    }
  }
);

// ==========================================
// 13. CHAT
// ==========================================

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

chatForm.addEventListener("submit", event => {
  event.preventDefault();

  const message = chatInput.value.trim();

  if (!message) return;

  const bubble = document.createElement("div");
  bubble.className = "message user-message";

  const author = document.createElement("span");
  author.className = "message-author";
  author.textContent = "You";

  const text = document.createElement("p");
  text.textContent = message;

  bubble.append(author, text);

  chatMessages.appendChild(bubble);

  chatInput.value = "";
  chatMessages.scrollTop = chatMessages.scrollHeight;
});

// ==========================================
// 14. START GAME
// ==========================================

drawBoard();

console.log("New game started!");
console.log("Player:", playerName);
console.log("Evil Levy:", evilName);

// Stockfish automatically plays first if assigned White.
// If assigned Black, you make the opening move.

