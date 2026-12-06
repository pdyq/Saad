(function (global) {
  "use strict";

  class KaiSalahDialogController {
    constructor(app) {
      this.app = app;
      this.openState = false;
      this.previousSoftkeys = { left: "", center: "SELECT", right: "" };
      this.elBackdrop = document.getElementById("kai-dialog-backdrop");
      this.elTitle = document.getElementById("kai-dialog-title");
      this.elMessage = document.getElementById("kai-dialog-message");
    }

    isOpen() {
      return this.openState;
    }

    open(message, title) {
      if (!this.elBackdrop) return;
      if (!this.openState) {
        this.previousSoftkeys = this.app.softkeys.get();
      }
      this.openState = true;
      if (this.elTitle) this.elTitle.innerText = title || "KaiSalah";
      if (this.elMessage) this.elMessage.innerText = message;
      this.elBackdrop.hidden = false;
      this.app.softkeys.set("", "OK", "");
    }

    close() {
      if (!this.openState || !this.elBackdrop) return;
      this.openState = false;
      this.elBackdrop.hidden = true;
      this.app.softkeys.set(
        this.previousSoftkeys.left,
        this.previousSoftkeys.center,
        this.previousSoftkeys.right
      );
    }

    handleKeyDown(event) {
      if (!this.openState) return false;

      if (event.key === "Enter" || event.key === "Backspace" || event.key === "Escape") {
        event.preventDefault();
        this.close();
      } else if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "SoftLeft", "SoftRight"].includes(
          event.key
        )
      ) {
        event.preventDefault();
      }
      return true;
    }
  }

  global.KaiSalahDialogController = KaiSalahDialogController;
})(window);
