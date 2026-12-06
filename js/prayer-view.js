(function (global) {
  "use strict";

  class KaiSalahPrayerView {
    constructor(app) {
      this.app = app;
      this.storage = global.KaiSalahStorage;
      this.elPrayerList = document.getElementById("prayer-list");
      this.elDateGregorian = document.getElementById("date-gregorian");
      this.elDateHijri = document.getElementById("date-hijri");
      this.lastRenderedDayData = null;
      this.lastClockDateKey = "";
      this.lastHighlightSignature = "";
      this.refreshTimer = null;
    }

    showLoading() {
      if (!this.elPrayerList) return;
      this.elPrayerList.innerHTML = "";
      this.lastRenderedDayData = null;
      this.lastClockDateKey = "";
      this.lastHighlightSignature = "";

      global.KaiSalahPrayerState.PRAYERS.forEach((prayer) => {
        const li = document.createElement("li");
        li.className = "kai-list-row is-compact";
        li.innerHTML = `<div class="kai-list-row-text"><div class="prayer-name-wrap"><span class="kai-list-row-primary prayer-name">${prayer}</span></div></div><strong class="kai-list-row-primary prayer-time">--:--</strong>`;
        this.elPrayerList.appendChild(li);
      });
    }

    render(dayData, dateOffset) {
      if (!this.elPrayerList) return;

      this.elPrayerList.innerHTML = "";
      this.lastRenderedDayData = dayData;
      this.lastClockDateKey = global.KaiSalahTime.formatDateKey(new Date());

      const timings = dayData.timings;
      const date = dayData.date;
      const cleanHijriMonth = global.KaiSalahTime.cleanHijriMonth(date.hijri.month.en);
      const hijriDay = Number(date.hijri.day) || date.hijri.day;
      const offset = global.KaiSalahPrayerState.getDateOffsetText(dateOffset);

      if (this.elDateGregorian) {
        this.elDateGregorian.innerText = date.readable + offset.offsetText;
      }
      if (this.elDateHijri) {
        this.elDateHijri.innerText = `${hijriDay} ${cleanHijriMonth} ${date.hijri.year}${offset.estimateText}`;
      }

      const state = global.KaiSalahPrayerState.getPrayerHighlightState(
        this.storage.getCachedSchedule(),
        dayData,
        dateOffset
      );
      this.lastHighlightSignature = global.KaiSalahPrayerState.getStateSignature(state);

      global.KaiSalahPrayerState.PRAYERS.forEach((prayer) => {
        const li = document.createElement("li");
        li.className = "kai-list-row is-compact";
        let badge = "";

        if (prayer === state.current) {
          li.classList.add("is-current");
          badge = '<span class="kai-row-badge prayer-badge prayer-badge--current">Now</span>';
        } else if (prayer === state.ending) {
          li.classList.add("is-ending");
          badge = '<span class="kai-row-badge prayer-badge prayer-badge--ending">Ends</span>';
        } else if (prayer === state.next) {
          li.classList.add("is-next");
          badge = '<span class="kai-row-badge prayer-badge prayer-badge--next">Next</span>';
        }

        li.innerHTML = `<div class="kai-list-row-text"><div class="prayer-name-wrap"><span class="kai-list-row-primary prayer-name">${prayer}</span>${badge}</div></div><strong class="kai-list-row-primary prayer-time">${timings[prayer]}</strong>`;
        this.elPrayerList.appendChild(li);
      });
    }

    refreshLiveHighlights() {
      if (this.app.currentScreen !== "main" || !this.lastRenderedDayData) return;

      const todayKey = global.KaiSalahTime.formatDateKey(new Date());
      if (todayKey !== this.lastClockDateKey) {
        this.app.loadData(false);
        return;
      }

      const state = global.KaiSalahPrayerState.getPrayerHighlightState(
        this.storage.getCachedSchedule(),
        this.lastRenderedDayData,
        this.app.dateOffset
      );
      const signature = global.KaiSalahPrayerState.getStateSignature(state);
      if (signature !== this.lastHighlightSignature) {
        this.render(this.lastRenderedDayData, this.app.dateOffset);
      }
    }

    startLiveRefresh() {
      if (this.refreshTimer !== null) return;
      this.refreshTimer = global.setInterval(() => this.refreshLiveHighlights(), 30000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
          this.refreshLiveHighlights();
        }
      });
    }
  }

  global.KaiSalahPrayerView = KaiSalahPrayerView;
})(window);
