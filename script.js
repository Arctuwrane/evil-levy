
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const game = new Chess();

const board = document.getElementById("chessboard");
const statusDisplay = document.getElementById("gameStatus");
const turnDisplay = document.getElementById("turnDisplay");

let selectedSquare = null;
let legalMoves = [];
let lastMove = null;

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

// Create the chessboard
function drawBoard() {
  board.innerHTML = "";

  const position = game.board();

  position.forEach((rank, row) => {
    rank.forEach((piece, col) => {
      const squareName =
        "abcdefgh"[col] + (8 - row);

      const square = document.createElement("div");

      square.className =
        `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;

      square.dataset.square = squareName;

      // Highlight the previous move
      if (
        lastMove &&
        (lastMove.from === squareName ||
         lastMove.to === squareName)
      ) {
        square.classList.add("last-move");
      }

      // Highlight selected piece
      if (selectedSquare === squareName) {
        square.classList.add("selected");
      }

      // Highlight legal destinations
      if (legalMoves.some(move => move.to === squareName)) {
        square.classList.add(
          piece ? "capture-target" : "legal-target"
        );
      }

      if (piece) {
        const pieceElement = document.createElement("span");

        pieceElement.className =
          `piece ${piece.color === "w" ? "white" : "black"}`;

        pieceElement.textContent =
          pieces[piece.color][piece.type];

        square.appendChild(pieceElement);
      }

      square.addEventListener("click", () => {
        handleSquareClick(squareName);
      });

      board.appendChild(square);
    });
  });

  updateStatus();
}

// Handle clicking squares
function handleSquareClick(square) {
  if (game.isGameOver()) return;

  const piece = game.get(square);

  // Select a piece belonging to the current player
  if (
    piece &&
    piece.color === game.turn()
  ) {
    selectedSquare = square;

    legalMoves = game.moves({
      square: square,
      verbose: true
    });

    drawBoard();
    return;
  }

  // Try moving the selected piece
  if (selectedSquare) {
    const possibleMove = legalMoves.find(
      move => move.to === square
    );

    if (possibleMove) {
      makeMove(selectedSquare, square);
    } else {
      selectedSquare = null;
      legalMoves = [];
      drawBoard();
    }
  }
}

// Make a legal move
function makeMove(from, to) {
  const movingPiece = game.get(from);

  let promotion = "q";

  // Ask which piece to promote to
  if (
    movingPiece &&
    movingPiece.type === "p" &&
    (to[1] === "8" || to[1] === "1")
  ) {
    const choice = prompt(
      "Promote to: queen (q), rook (r), bishop (b), knight (n)",
      "q"
    );

    if (choice === null) return;

    promotion = choice.toLowerCase();

    if (!["q", "r", "b", "n"].includes(promotion)) {
      alert("Invalid promotion piece. Choose q, r, b, or n.");
      return;
    }
  }

  try {
    const move = game.move({
      from: from,
      to: to,
      promotion: promotion
    });

    if (move) {
      lastMove = {
        from: move.from,
        to: move.to
      };

      selectedSquare = null;
      legalMoves = [];

      drawBoard();
    }
  } catch (error) {
    console.log("Illegal move:", error.message);
  }
}

// Update the game status
function updateStatus() {
  const turn = game.turn() === "w" ? "White" : "Black";

  if (game.isCheckmate()) {
    const winner = turn === "White" ? "Black" : "White";

    statusDisplay.textContent =
      `CHECKMATE! ${winner} WINS!`;

    turnDisplay.textContent = "Game over";
  }

  else if (game.isStalemate()) {
    statusDisplay.textContent = "STALEMATE! DRAW!";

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

    turnDisplay.textContent = `${turn} to move`;
  }
}

// Undo last move
document.getElementById("undoButton").addEventListener(
  "click",
  () => {
    game.undo();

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

// Restart game
document.getElementById("restartButton").addEventListener(
  "click",
  () => {
    game.reset();

    selectedSquare = null;
    legalMoves = [];
    lastMove = null;

    drawBoard();
  }
);

// Chat functionality (AI not connected yet)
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

// Start the game
drawBoard();
