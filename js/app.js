(function (global) {
  "use strict";

  class KaiSalahApp {
    constructor() {
      this.currentScreen = "";
      this.dateOffset = 0;
      this.storage = global.KaiSalahStorage;
      this.alarmScheduler = global.KaiSalahAlarmScheduler;

      this.screens = {
        main: document.getElementById("main-screen"),
        settings: document.getElementById("settings-screen")
      };

      this.softkeys = new global.KaiSalahSoftkeys();
      this.dialog = new global.KaiSalahDialogController(this);
      this.prayerView = new global.KaiSalahPrayerView(this);
      this.settings = new global.KaiSalahSettingsController(this);
    }

    init() {
      global.KaiSalahServiceWorker.ensureSystemMessageSubscriptions();
      global.KaiSalahServiceWorker.requestNotificationPermission();

      this.settings.hydrate();
      this.prayerView.startLiveRefresh();
      document.addEventListener("keydown", (event) => this.handleKeyDown(event));

      const savedAddress = this.storage.getAddress();
      if (savedAddress) {
        this.showScreen("main");
        this.loadData(false);
      } else {
        this.showScreen("settings");
      }
    }

    showScreen(screenName) {
      this.currentScreen = screenName;
      this.screens.main.style.display = screenName === "main" ? "flex" : "none";
      this.screens.settings.style.display = screenName === "settings" ? "flex" : "none";

      if (document.activeElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }

      if (screenName === "main") {
        this.softkeys.set(this.dateOffset !== 0 ? "Today" : "", "RELOAD", "Settings");
      } else {
        this.settings.show();
      }
    }

    resetDateOffset() {
      this.dateOffset = 0;
    }

    loadData(forceRefresh) {
      this.softkeys.setLeft(this.dateOffset !== 0 ? "Today" : "");

      const targetDate = global.KaiSalahTime.getTargetDateObj(this.dateOffset);
      const dateKey = global.KaiSalahTime.formatDateKey(targetDate);
      const cache = this.storage.getCachedSchedule();

      if (!forceRefresh && cache[dateKey]) {
        this.prayerView.render(cache[dateKey], this.dateOffset);
        this.alarmScheduler.syncPrayerAlarm();
        return;
      }

      this.prayerView.showLoading();

      const method = this.storage.getCalcMethod();
      const school = this.storage.getAsrSchool();
      const address = this.storage.getAddress();

      global.KaiSalahApi.fetchMonthlyCache(address, method, school)
        .then((newCache) => {
          if (newCache[dateKey]) {
            this.prayerView.render(newCache[dateKey], this.dateOffset);
          }
          this.alarmScheduler.syncPrayerAlarm();
        })
        .catch(() => {
          this.dialog.open(
            "Failed to load prayer times. Check your internet connection or location.",
            "Connection Error"
          );
        });
    }

    handleKeyDown(event) {
      if (this.dialog.isOpen()) {
        this.dialog.handleKeyDown(event);
        return;
      }

      if (this.currentScreen === "settings") {
        this.settings.handleKeyDown(event);
        return;
      }

      if (this.currentScreen === "main") {
        this.handleMainKeyDown(event);
      }
    }

    handleMainKeyDown(event) {
      if (event.key === "Enter") {
        event.preventDefault();
        this.loadData(true);
      } else if (event.key === "SoftRight") {
        event.preventDefault();
        this.showScreen("settings");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        this.dateOffset--;
        this.loadData(false);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        this.dateOffset++;
        this.loadData(false);
      } else if (event.key === "SoftLeft") {
        event.preventDefault();
        if (this.dateOffset !== 0) {
          this.dateOffset = 0;
          this.loadData(false);
        }
      } else if (event.key === "#") {
        event.preventDefault();
        this.handleTestAlarm();
      }
    }

    handleTestAlarm() {
      const alarmManager =
        global.navigator && global.navigator.b2g && global.navigator.b2g.alarmManager;

      if (!alarmManager) {
        this.dialog.open(
          "Alarm Manager is not supported in this browser.",
          "Test Alarm"
        );
        return;
      }

      this.alarmScheduler.setTestAlarm()
        .then(() => {
          this.dialog.open("Test Fajr alarm set for 5 seconds.", "Test Alarm");
        })
        .catch((err) => {
          this.dialog.open(
            "Failed: " + (err && err.message ? err.message : err),
            "Test Alarm"
          );
        });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    try {
      const app = new KaiSalahApp();
      global.kaiSalahApp = app;
      app.init();
    } catch (err) {
      console.error("[KaiSalah] Launch failed:", err);
    }
  });

  global.KaiSalahApp = KaiSalahApp;
})(window);
