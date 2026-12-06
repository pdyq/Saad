(function (global) {
  "use strict";

  const PRAYERS = Object.freeze([
    "Fajr",
    "Sunrise",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha"
  ]);

  const ALARM_PRAYERS = Object.freeze([
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha"
  ]);

  function emptyState() {
    return { current: null, next: null, ending: null };
  }

  function getPrayerHighlightState(cache, currentDayData, dateOffset, now) {
    const current = now || new Date();
    if (Math.abs(dateOffset) > 1) {
      return emptyState();
    }

    const todayKey = global.KaiSalahTime.formatDateKey(current);
    const todayData = cache[todayKey] || (dateOffset === 0 ? currentDayData : null);
    if (!todayData || !todayData.timings) {
      return emptyState();
    }

    const timings = todayData.timings;
    const fajr = global.KaiSalahTime.parseMinutes(timings.Fajr);
    const sunrise = global.KaiSalahTime.parseMinutes(timings.Sunrise);
    const dhuhr = global.KaiSalahTime.parseMinutes(timings.Dhuhr);
    const asr = global.KaiSalahTime.parseMinutes(timings.Asr);
    const maghrib = global.KaiSalahTime.parseMinutes(timings.Maghrib);
    const isha = global.KaiSalahTime.parseMinutes(timings.Isha);

    if ([fajr, sunrise, dhuhr, asr, maghrib, isha].some((value) => value === null)) {
      return emptyState();
    }

    const nowMinutes = global.KaiSalahTime.getNowMinutes(current);

    if (nowMinutes < fajr) {
      if (dateOffset === -1) return { current: "Isha", next: null, ending: null };
      if (dateOffset === 0) return { current: null, next: "Fajr", ending: null };
      return emptyState();
    }
    if (nowMinutes >= isha) {
      if (dateOffset === 0) return { current: "Isha", next: null, ending: null };
      if (dateOffset === 1) return { current: null, next: "Fajr", ending: null };
      return emptyState();
    }

    if (dateOffset !== 0) {
      return emptyState();
    }
    if (nowMinutes < sunrise) {
      return { current: "Fajr", next: "Dhuhr", ending: "Sunrise" };
    }
    if (nowMinutes < dhuhr) {
      return { current: null, next: "Dhuhr", ending: null };
    }
    if (nowMinutes < asr) {
      return { current: "Dhuhr", next: "Asr", ending: null };
    }
    if (nowMinutes < maghrib) {
      return { current: "Asr", next: "Maghrib", ending: null };
    }
    return { current: "Maghrib", next: "Isha", ending: null };
  }

  function getDateOffsetText(dateOffset) {
    if (dateOffset === 0) {
      return { offsetText: "", estimateText: "" };
    }
    const sign = dateOffset > 0 ? "+" : "";
    const dayLabel = Math.abs(dateOffset) === 1 ? "Day" : "Days";
    return {
      offsetText: ` (${sign}${dateOffset} ${dayLabel})`,
      estimateText: " (est.)"
    };
  }

  function getStateSignature(state) {
    return `${state.current || ""}|${state.ending || ""}|${state.next || ""}`;
  }

  const KaiSalahPrayerState = {
    PRAYERS,
    ALARM_PRAYERS,
    getPrayerHighlightState,
    getDateOffsetText,
    getStateSignature
  };

  global.KaiSalahPrayerState = KaiSalahPrayerState;
})(window);
