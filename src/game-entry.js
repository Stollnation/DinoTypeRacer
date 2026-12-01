import { mobileEmailDraft, mobileGameLink } from "./mobile-links.js";

const lobby = document.querySelector("#phoneLobby");
const onPhone = getComputedStyle(lobby).display !== "none";

function enterGame() {
  document.documentElement.classList.add("keyboard-game");
  void import("./expedition-frame.js").catch(() => {}); // Optional decoration.
  void import("./app.js").catch(error => {
    console.error("Dino Type Racer could not load.", error);
    // Even if the desktop modules cannot load, never strand a phone on an empty screen.
    if (onPhone) {
      document.documentElement.classList.remove("keyboard-game");
      document.querySelector("#phoneHandoff").open = true;
      document.querySelector("#phoneStatus").textContent = "The game couldn’t load here. Use the link to open it on your computer.";
    } else {
      const message = document.createElement("p");
      message.setAttribute("role", "alert");
      message.textContent = "The game couldn’t load. Check your connection, then refresh to try again.";
      document.querySelector(".app-shell main").prepend(message);
    }
  });
}

if (!onPhone) {
  enterGame();
} else {
  // Some webviews change primary pointer emulation while editing or sharing.
  // Keep the entrance stable until the player explicitly asks for the keyboard game.
  document.documentElement.classList.add("phone-game");
  const form = document.querySelector("#phoneEmailForm");
  const email = document.querySelector("#phoneEmail");
  const link = document.querySelector("#phoneGameLink");
  const status = document.querySelector("#phoneStatus");
  const syncLink = () => {
    if (location.hash === "#adventure" && !document.documentElement.classList.contains("keyboard-game")) {
      enterGame();
    }
    link.value = mobileGameLink(location.hash);
    document.querySelector("#phonePlay").textContent = location.hash === "#challenge" ? "Play the Daily Challenge" : "Play Dino Type Racer";
  };
  syncLink();
  window.addEventListener("hashchange", syncLink);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = "Send the draft from your mail app. If it didn’t open, copy the game link below.";
    location.href = mobileEmailDraft(email.value, location.hash);
  });
  document.querySelector("#phoneCopy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(mobileGameLink(location.hash));
      status.textContent = "Game link copied.";
    } catch {
      link.focus();
      link.select();
      link.setSelectionRange(0, link.value.length);
      status.textContent = "The link is selected. Touch and hold it, then choose Copy.";
    }
  });
  document.querySelector("#phoneKeyboard").addEventListener("click", enterGame);
  for (const element of [form, document.querySelector("#phoneCopy"), document.querySelector("#phoneKeyboard")]) element.hidden = false;
  document.querySelector("#phoneMailFallback").hidden = true;
}
