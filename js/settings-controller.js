(function (global) {
  "use strict";

  class KaiSalahSettingsController {
    constructor(app) {
      this.app = app;
      this.storage = global.KaiSalahStorage;
      this.navItems = [];
      this.currentIndex = 0;

      this.elGroupCity = document.getElementById("group-city");
      this.elGroupCalc = document.getElementById("group-calc");
      this.elGroupAsr = document.getElementById("group-asr");
      this.elGroupNotif = document.getElementById("group-notif");
      this.elGroupAdhan = document.getElementById("group-adhan");

      this.elCalcMethod = document.getElementById("calc-method");
      this.elAsrSchool = document.getElementById("asr-school");
      this.elCityInput = document.getElementById("city-input");
      this.elNotifSelect = document.getElementById("notif-select");
      this.elAdhanSelect = document.getElementById("adhan-select");

      this.bindEvents();
    }

    bindEvents() {
      [this.elCalcMethod, this.elAsrSchool, this.elNotifSelect, this.elAdhanSelect]
        .forEach((select) => {
          if (select) {
            select.addEventListener("change", () => select.blur());
          }
        });

      if (this.elCityInput) {
        this.elCityInput.addEventListener("focus", () => this.updateSettingsSoftkeys());
        this.elCityInput.addEventListener("blur", () => {
          if (this.app.currentScreen === "settings" && !this.app.dialog.isOpen()) {
            this.updateSettingsSoftkeys();
          }
        });
      }
    }

    hydrate() {
      if (this.storage.hasCalcMethod()) {
        if (this.elCalcMethod) this.elCalcMethod.value = this.storage.getCalcMethod();
        if (this.elAsrSchool) this.elAsrSchool.value = this.storage.getAsrSchool();
      }

      this.syncOptionSelectors();

      const savedAddress = this.storage.getAddress();
      if (savedAddress && this.elCityInput) {
        this.elCityInput.value = savedAddress;
      }
    }

    syncOptionSelectors() {
      if (this.elNotifSelect) {
        this.elNotifSelect.value = this.storage.getNotifEnabled() ? "true" : "false";
      }
      if (this.elAdhanSelect) {
        this.elAdhanSelect.value = this.storage.getAdhanEnabled() ? "true" : "false";
      }
    }

    show() {
      this.setupNavigation();
      this.updateSettingsSoftkeys();
    }

    setupNavigation() {
      this.navItems = [
        this.elGroupCity,
        this.elGroupCalc,
        this.elGroupAsr,
        this.elGroupNotif,
        this.elGroupAdhan
      ].filter(Boolean);
      this.currentIndex = 0;
      this.updateHighlight();
    }

    updateHighlight() {
      this.navItems.forEach((el) => el.classList.remove("is-focused"));
      const active = this.navItems[this.currentIndex];
      if (active) {
        active.classList.add("is-focused");
        active.scrollIntoView({ block: "nearest" });
        this.updateSettingsSoftkeys();
      }
    }

    updateSettingsSoftkeys() {
      const hasSavedCity = Boolean(this.storage.getAddress());
      const centerLabel =
        document.activeElement === this.elCityInput ? "DONE" : "SELECT";
      this.app.softkeys.set(hasSavedCity ? "Back" : "", centerLabel, "Save");
    }

    restoreSavedChoices() {
      if (this.storage.hasCalcMethod()) {
        if (this.elCalcMethod) this.elCalcMethod.value = this.storage.getCalcMethod();
        if (this.elAsrSchool) this.elAsrSchool.value = this.storage.getAsrSchool();
      }
      this.syncOptionSelectors();
    }

    cancel() {
      if (!this.storage.getAddress()) return false;
      this.restoreSavedChoices();
      this.app.showScreen("main");
      return true;
    }

    save() {
      if (document.activeElement === this.elCityInput) {
        this.elCityInput.blur();
      }

      const city = this.elCityInput ? this.elCityInput.value.trim() : "";
      if (!city) {
        this.app.dialog.open("Please type a location.", "Missing Location");
        return false;
      }

      const notifEnabled = this.elNotifSelect
        ? this.elNotifSelect.value !== "false"
        : true;
      const adhanEnabled = this.elAdhanSelect
        ? this.elAdhanSelect.value !== "false"
        : true;

      this.storage.setCalcMethod(this.elCalcMethod.value);
      this.storage.setAsrSchool(this.elAsrSchool.value);
      this.storage.setAddress(city);
      this.storage.setNotifEnabled(notifEnabled);
      this.storage.setAdhanEnabled(adhanEnabled);

      this.storage.syncToIndexedDB(
        this.storage.getCachedSchedule(),
        notifEnabled
      );

      this.app.resetDateOffset();
      this.app.showScreen("main");
      this.app.loadData(true);
      return true;
    }

    handleKeyDown(event) {
      if (document.activeElement === this.elCityInput) {
        if (event.key === "SoftRight") {
          event.preventDefault();
          this.save();
          return true;
        }

        if (
          event.key === "Enter" ||
          event.key === "ArrowUp" ||
          event.key === "ArrowDown"
        ) {
          this.elCityInput.blur();
          if (event.key === "Enter") {
            event.preventDefault();
            return true;
          }
        } else {
          return true;
        }
      }

      if (document.activeElement && document.activeElement.tagName === "SELECT") {
        if (
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
        ) {
          document.activeElement.blur();
        }
      }

      if (this.navItems.length === 0) return true;
      const activeGroup = this.navItems[this.currentIndex];

      if (event.key === "ArrowUp") {
        event.preventDefault();
        this.currentIndex = (this.currentIndex - 1 + this.navItems.length) % this.navItems.length;
        this.updateHighlight();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        this.currentIndex = (this.currentIndex + 1) % this.navItems.length;
        this.updateHighlight();
      } else if (event.key === "Enter") {
        event.preventDefault();
        const control = activeGroup.querySelector("input, select");
        if (control) {
          control.focus();
          control.click();
        }
      } else if (event.key === "SoftRight") {
        event.preventDefault();
        this.save();
      } else if (
        event.key === "SoftLeft" ||
        event.key === "Backspace" ||
        event.key === "Escape"
      ) {
        if (this.cancel()) {
          event.preventDefault();
        }
      }

      return true;
    }
  }

  global.KaiSalahSettingsController = KaiSalahSettingsController;
})(window);
