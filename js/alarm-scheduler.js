(function (global) {
  "use strict";

  function getAlarmManager() {
    return global.navigator && global.navigator.b2g && global.navigator.b2g.alarmManager;
  }

  function findNextAlarm(cache) {
    const prayers = global.KaiSalahPrayerState.ALARM_PRAYERS;
    const now = Date.now() + 2000;

    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const d = global.KaiSalahTime.getTargetDateObj(dayOffset);
      const key = global.KaiSalahTime.formatDateKey(d);
      const dayData = cache[key];
      if (!dayData || !dayData.timings) continue;

      for (const prayer of prayers) {
        const rawTime = dayData.timings[prayer];
        if (!rawTime) continue;
        const [hours, minutes] = rawTime.split(":").map(Number);
        const target = new Date(
          d.getFullYear(),
          d.getMonth(),
          d.getDate(),
          hours,
          minutes,
          0,
          0
        );

        if (target.getTime() > now) {
          return { date: target, prayer, time: rawTime };
        }
      }
    }
    return null;
  }

  function addNextAlarm(alarmManager, cache) {
    const next = findNextAlarm(cache);
    if (!next) return;
    return alarmManager.add({
      date: next.date,
      ignoreTimezone: true,
      data: {
        prayer: next.prayer,
        time: next.time
      }
    });
  }

  function syncPrayerAlarm() {
    const alarmManager = getAlarmManager();
    if (!alarmManager) return;

    global.KaiSalahServiceWorker.ensureSystemMessageSubscriptions()
      .then(() => alarmManager.getAll())
      .then((alarms) => {
        alarms.forEach((alarm) => alarmManager.remove(alarm.id));

        if (!global.KaiSalahStorage.getNotifEnabled()) return;
        return addNextAlarm(alarmManager, global.KaiSalahStorage.getCachedSchedule());
      })
      .catch(() => {});
  }

  function scheduleNextAlarm() {
    const alarmManager = getAlarmManager();
    if (!alarmManager) return;

    const cache = global.KaiSalahStorage.getCachedSchedule();
    return alarmManager.getAll()
      .then((alarms) => {
        alarms.forEach((alarm) => alarmManager.remove(alarm.id));
        return addNextAlarm(alarmManager, cache);
      })
      .catch(() => {});
  }

  function setTestAlarm() {
    const alarmManager = getAlarmManager();
    if (!alarmManager) {
      return Promise.reject(new Error("Alarm Manager is not supported in this browser."));
    }

    const cache = global.KaiSalahStorage.getCachedSchedule();
    const todayKey = global.KaiSalahTime.formatDateKey(new Date());
    const fajrTime =
      (cache[todayKey] && cache[todayKey].timings && cache[todayKey].timings.Fajr) ||
      "05:30";

    return global.navigator.serviceWorker.ready
      .then((registration) => {
        if (!registration.systemMessageManager) {
          throw new Error("systemMessageManager not available");
        }
        return registration.systemMessageManager.subscribe("alarm");
      })
      .then(() => alarmManager.getAll())
      .then((alarms) => {
        alarms.forEach((alarm) => alarmManager.remove(alarm.id));
        return alarmManager.add({
          date: new Date(Date.now() + 5000),
          ignoreTimezone: true,
          data: {
            prayer: "Fajr",
            time: fajrTime
          }
        });
      });
  }

  global.KaiSalahAlarmScheduler = {
    syncPrayerAlarm,
    scheduleNextAlarm,
    setTestAlarm
  };
})(window);
