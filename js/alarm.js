(function (global) {
  "use strict";

  class KaiSalahAlarmPage {
    constructor() {
      const params = new URLSearchParams(global.location.search);
      this.prayerName = params.get("prayer") || "";
      this.prayerTime = params.get("time") || "";
      this.storage = global.KaiSalahStorage;
      this.scheduler = global.KaiSalahAlarmScheduler;
      this.adhanAudio = null;
      this.stopTimer = null;

      this.elPrayer = document.getElementById("alert-prayer");
      this.elTime = document.getElementById("alert-time");
      this.elSubtitle = document.getElementById("alert-subtitle");
    }

    init() {
      this.inferPrayerFromCache();
      if (!this.prayerName) this.prayerName = "Prayer";

      if (this.elPrayer) this.elPrayer.innerText = this.prayerName;
      if (this.elTime) this.elTime.innerText = this.prayerTime;
      if (this.elSubtitle) {
        this.elSubtitle.innerText = `It is time for ${this.prayerName}`;
      }

      if (this.storage.getNotifEnabled()) {
        this.scheduler.scheduleNextAlarm();
      }

      if (this.storage.getAdhanEnabled()) {
        this.adhanAudio = new Audio("/assets/adhan.mp3");
        this.adhanAudio.mozAudioChannelType = "alarm";
        this.adhanAudio.play().catch(() => {});

        this.stopTimer = global.setTimeout(() => {
          if (!this.adhanAudio) return;
          this.adhanAudio.pause();
          this.adhanAudio.currentTime = 0;
        }, 30000);
      }

      document.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Backspace" || event.key === "Escape") {
          event.preventDefault();
          this.quitAlert();
        }
      });
    }

    inferPrayerFromCache() {
      if (this.prayerName && this.prayerName !== "Prayer") return;

      try {
        const cache = this.storage.getCachedSchedule();
        const now = new Date();
        const todayData = cache[global.KaiSalahTime.formatDateKey(now)];

        if (todayData && todayData.timings) {
          for (const prayer of global.KaiSalahPrayerState.ALARM_PRAYERS) {
            const rawTime = todayData.timings[prayer];
            if (!rawTime) continue;

            const [hours, minutes] = rawTime.split(":").map(Number);
            const target = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate(),
              hours,
              minutes,
              0,
              0
            );
            const diff = now.getTime() - target.getTime();

            if (diff >= -60000 && diff <= 15 * 60000) {
              this.prayerName = prayer;
              this.prayerTime = this.prayerTime || rawTime;
              break;
            }
          }
        }
      } catch (_err) {
        // Keep the generic "Prayer" fallback if the cached schedule is invalid.
      }
    }

    quitAlert() {
      if (this.stopTimer) global.clearTimeout(this.stopTimer);
      if (this.adhanAudio) {
        this.adhanAudio.pause();
        this.adhanAudio.currentTime = 0;
      }

      global.close();
      global.location.replace("/index.html");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    try {
      const page = new KaiSalahAlarmPage();
      global.kaiSalahAlarmPage = page;
      page.init();
    } catch (err) {
      console.error("[KaiSalah] Alarm page launch failed:", err);
    }
  });

  global.KaiSalahAlarmPage = KaiSalahAlarmPage;
})(window);
