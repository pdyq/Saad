(function (global) {
  "use strict";

  function fetchMonthlyCache(address, method, school) {
    const now = new Date();
    const m1 = now.getMonth() + 1;
    const y1 = now.getFullYear();

    const nextMonthDate = new Date(y1, now.getMonth() + 1, 1);
    const m2 = nextMonthDate.getMonth() + 1;
    const y2 = nextMonthDate.getFullYear();

    const url1 = `https://api.aladhan.com/v1/calendarByAddress/${y1}/${m1}?address=${encodeURIComponent(address)}&method=${method}&school=${school}`;
    const url2 = `https://api.aladhan.com/v1/calendarByAddress/${y2}/${m2}?address=${encodeURIComponent(address)}&method=${method}&school=${school}`;

    return Promise.all([
      fetch(url1).then((response) => response.json()),
      fetch(url2).then((response) => response.json())
    ]).then(([res1, res2]) => {
      if (res1.code !== 200 || !Array.isArray(res1.data)) {
        throw new Error("Invalid location or API error");
      }

      const cache = {};
      const combined = [
        ...res1.data,
        ...(Array.isArray(res2.data) ? res2.data : [])
      ];

      combined.forEach((dayObj) => {
        const cleanTimings = {};
        global.KaiSalahPrayerState.PRAYERS.forEach((prayer) => {
          cleanTimings[prayer] = (dayObj.timings[prayer] || "").split(" ")[0];
        });
        cache[dayObj.date.gregorian.date] = {
          timings: cleanTimings,
          date: {
            readable: dayObj.date.readable,
            hijri: dayObj.date.hijri
          }
        };
      });

      global.KaiSalahStorage.setCachedSchedule(cache);
      global.KaiSalahStorage.syncToIndexedDB(
        cache,
        global.KaiSalahStorage.getNotifEnabled()
      );
      return cache;
    });
  }

  global.KaiSalahApi = { fetchMonthlyCache };
})(window);
