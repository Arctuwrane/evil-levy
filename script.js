
const startingPosition = [
  ["♜", "♞", "♝", "♛", "♚", "♝", "♞", "♜"],
  ["♟", "♟", "♟", "♟", "♟", "♟", "♟", "♟"],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["", "", "", "", "", "", "", ""],
  ["♙", "♙", "♙", "♙", "♙", "♙", "♙", "♙"],
  ["♖", "♘", "♗", "♕", "♔", "♗", "♘", "♖"]
];

const board = document.getElementById("chessboard");

startingPosition.forEach((rank, row) => {
  rank.forEach((piece, col) => {
    const square = document.createElement("div");

    square.className =
      `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;

    if (piece) {
      const pieceElement = document.createElement("span");

      pieceElement.className =
        `piece ${row < 2 ? "black" : "white"}`;

      pieceElement.textContent = piece;
      square.appendChild(pieceElement);
    }

    board.appendChild(square);
  });
});

// Chat interface
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

chatForm.addEventListener("submit", (event) => {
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
