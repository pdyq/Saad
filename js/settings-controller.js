(function (global) {
  "use strict";

  class KaiSalahSettingsController {
    constructor(app) {
      this.app = app;
      this.storage = global.KaiSalahStorage;
      this.navItems = [];
      this.currentIndex = 0;

      this.elGroupCity = document.getElementById("group-city");
      this.elGroupTheme = document.getElementById("group-theme");
      this.elGroupAccent = document.getElementById("group-accent");
      this.elGroupCalc = document.getElementById("group-calc");
      this.elGroupAsr = document.getElementById("group-asr");
      this.elGroupNotif = document.getElementById("group-notif");
      this.elGroupAdhan = document.getElementById("group-adhan");

      this.elCalcMethod = document.getElementById("calc-method");
      this.elAsrSchool = document.getElementById("asr-school");
      this.elCityInput = document.getElementById("city-input");
      this.elNotifSelect = document.getElementById("notif-select");
      this.elAdhanSelect = document.getElementById("adhan-select");
      this.elThemeSelect = document.getElementById("theme-select");
      this.elAccentSelect = document.getElementById("accent-select");
      this.elAccentValue = document.getElementById("accent-value");
      this.elAccentSwatch = document.getElementById("accent-swatch");
      this.elAccentPicker = document.getElementById("accent-picker");
      this.elAccentOptions = Array.from(
        document.querySelectorAll("#accent-picker-list .accent-option")
      );
      this.accentPickerOpen = false;
      this.accentPickerIndex = 0;

      this.bindEvents();
    }

    bindEvents() {
      [
        this.elCalcMethod,
        this.elAsrSchool,
        this.elNotifSelect,
        this.elAdhanSelect,
        this.elThemeSelect,
        this.elAccentSelect
      ].forEach((select) => {
        if (select) {
          select.addEventListener("change", () => select.blur());
        }
      });

      if (this.elThemeSelect) {
        this.elThemeSelect.addEventListener("change", () => this.applyPreview());
      }

      if (this.elAccentSelect) {
        this.elAccentSelect.addEventListener("change", () => {
          this.updateAccentSwatch();
          this.applyPreview();
        });
      }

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
      if (global.KaiSalahTheme) {
        if (this.elThemeSelect) {
          this.elThemeSelect.value = global.KaiSalahTheme.getTheme();
        }
        if (this.elAccentSelect) {
          this.elAccentSelect.value = global.KaiSalahTheme.getAccent();
        }
      }
      this.updateAccentSwatch();
    }

    updateAccentSwatch() {
      if (!this.elAccentSelect) return;
      const accent = this.elAccentSelect.value;
      if (this.elAccentSwatch) {
        this.elAccentSwatch.setAttribute("data-swatch", accent);
      }
      if (this.elAccentValue) {
        const option = this.elAccentSelect.options[this.elAccentSelect.selectedIndex];
        this.elAccentValue.textContent = option ? option.textContent : "Purple";
      }
    }

    applyPreview() {
      if (!global.KaiSalahTheme) return;
      global.KaiSalahTheme.preview(
        this.elThemeSelect ? this.elThemeSelect.value : "light",
        this.elAccentSelect ? this.elAccentSelect.value : "purple"
      );
    }

    show() {
      this.closeAccentPicker();
      this.setupNavigation();
      this.updateSettingsSoftkeys();
    }

    setupNavigation() {
      this.navItems = [
        this.elGroupCity,
        this.elGroupTheme,
        this.elGroupAccent,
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

    openAccentPicker() {
      if (!this.elAccentPicker || this.elAccentOptions.length === 0) return;
      this.accentPickerOpen = true;
      this.accentPickerIndex = Math.max(
        0,
        this.elAccentOptions.findIndex(
          (el) => el.dataset.accent === this.elAccentSelect.value
        )
      );
      this.elAccentPicker.hidden = false;
      this.updateAccentPickerHighlight();
      this.app.softkeys.set("Back", "SELECT", "");
    }

    closeAccentPicker() {
      if (this.elAccentPicker) this.elAccentPicker.hidden = true;
      this.accentPickerOpen = false;
      if (this.app.currentScreen === "settings") {
        this.updateSettingsSoftkeys();
      }
    }

    updateAccentPickerHighlight() {
      this.elAccentOptions.forEach((el, index) => {
        const checked = el.dataset.accent === this.elAccentSelect.value;
        el.classList.toggle("is-focused", index === this.accentPickerIndex);
        el.classList.toggle("is-current", checked);
        el.setAttribute("aria-selected", checked ? "true" : "false");
        const radio = el.querySelector(".kai-radio-btn");
        if (radio) radio.classList.toggle("is-checked", checked);
      });
      const active = this.elAccentOptions[this.accentPickerIndex];
      if (active) active.scrollIntoView({ block: "nearest" });
    }

    chooseAccent() {
      const option = this.elAccentOptions[this.accentPickerIndex];
      if (!option || !this.elAccentSelect) return;
      this.elAccentSelect.value = option.dataset.accent;
      this.updateAccentSwatch();
      this.applyPreview();
      this.closeAccentPicker();
    }

    handleAccentPickerKeyDown(event) {
      if (event.key === "ArrowUp") {
        event.preventDefault();
        this.accentPickerIndex =
          (this.accentPickerIndex - 1 + this.elAccentOptions.length) %
          this.elAccentOptions.length;
        this.updateAccentPickerHighlight();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        this.accentPickerIndex =
          (this.accentPickerIndex + 1) % this.elAccentOptions.length;
        this.updateAccentPickerHighlight();
      } else if (event.key === "Enter") {
        event.preventDefault();
        this.chooseAccent();
      } else if (
        event.key === "SoftLeft" ||
        event.key === "Backspace" ||
        event.key === "Escape"
      ) {
        event.preventDefault();
        this.closeAccentPicker();
      } else if (event.key === "SoftRight") {
        event.preventDefault();
      }
      return true;
    }

    restoreSavedChoices() {
      if (this.storage.hasCalcMethod()) {
        if (this.elCalcMethod) this.elCalcMethod.value = this.storage.getCalcMethod();
        if (this.elAsrSchool) this.elAsrSchool.value = this.storage.getAsrSchool();
      }
      this.syncOptionSelectors();
      this.applyPreview();
    }

    cancel() {
      if (!this.storage.getAddress()) return false;
      this.closeAccentPicker();
      this.restoreSavedChoices();
      this.app.showScreen("main");
      return true;
    }

    save() {
      this.closeAccentPicker();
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

      const theme = this.elThemeSelect ? this.elThemeSelect.value : "light";
      const accent = this.elAccentSelect ? this.elAccentSelect.value : "purple";

      this.storage.setCalcMethod(this.elCalcMethod.value);
      this.storage.setAsrSchool(this.elAsrSchool.value);
      this.storage.setAddress(city);
      this.storage.setNotifEnabled(notifEnabled);
      this.storage.setAdhanEnabled(adhanEnabled);

      if (global.KaiSalahTheme) {
        global.KaiSalahTheme.setTheme(theme);
        global.KaiSalahTheme.setAccent(accent);
      }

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
      if (this.accentPickerOpen) {
        return this.handleAccentPickerKeyDown(event);
      }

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
        if (activeGroup === this.elGroupAccent) {
          this.openAccentPicker();
          return true;
        }
        const control = activeGroup.querySelector("input:not([type=hidden]), select:not(.accent-select-native)");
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
