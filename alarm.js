document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  let prayerName = params.get("prayer") || "";
  let prayerTime = params.get("time") || "";

  // Fallback to cached schedule if opened without query parameters
  if (!prayerName || prayerName === "Prayer") {
    try {
      const cache = JSON.parse(localStorage.getItem("prayerCache") || "{}");
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      const todayData = cache[`${dd}-${mm}-${yyyy}`];

      if (todayData && todayData.timings) {
        const prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
        for (const p of prayers) {
          const rawTime = todayData.timings[p];
          if (!rawTime) continue;
          const [hh, min] = rawTime.split(":").map(Number);
          const target = new Date(yyyy, now.getMonth(), now.getDate(), hh, min, 0, 0);
          const diff = now.getTime() - target.getTime();
          if (diff >= -60000 && diff <= 15 * 60000) {
            prayerName = p;
            prayerTime = prayerTime || rawTime;
            break;
          }
        }
      }
    } catch (_) {}
  }

  if (!prayerName) prayerName = "Prayer";

  document.getElementById("alert-prayer").innerText = prayerName;
  document.getElementById("alert-time").innerText = prayerTime;
  document.getElementById("alert-subtitle").innerText = `It is time for ${prayerName}`;

  let adhanAudio = null;
  let stopTimer = null;

  // 1. Check prayer notification toggle -> if true, schedule the next alarm
  const notifEnabled = localStorage.getItem("notifEnabled") !== "false";
  if (notifEnabled) {
    scheduleNextAlarm();
  }

  // 2. Check Adhan recording toggle -> if true, play 30-second audio
  const adhanEnabled = localStorage.getItem("adhanEnabled") !== "false";
  if (adhanEnabled) {
    adhanAudio = new Audio("adhan.mp3");
    adhanAudio.mozAudioChannelType = "alarm";
    adhanAudio.play().catch(() => {});

    // Stop playback cleanly at 30 seconds
    stopTimer = setTimeout(() => {
      if (adhanAudio) {
        adhanAudio.pause();
        adhanAudio.currentTime = 0;
      }
    }, 30000);
  }

  function scheduleNextAlarm() {
    const alarmManager = navigator.b2g && navigator.b2g.alarmManager;
    if (!alarmManager) return;

    let cache = {};
    try {
      cache = JSON.parse(localStorage.getItem("prayerCache") || "{}");
    } catch (_) {
      return;
    }

    alarmManager.getAll().then((alarms) => {
      alarms.forEach((a) => alarmManager.remove(a.id));

      const prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
      const now = Date.now() + 2000;

      for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
        const d = new Date();
        d.setDate(d.getDate() + dayOffset);
        const dd = String(d.getDate()).padStart(2, "0");
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const yyyy = d.getFullYear();
        const key = `${dd}-${mm}-${yyyy}`;
        const dayData = cache[key];
        if (!dayData || !dayData.timings) continue;

        for (const p of prayers) {
          const rawTime = dayData.timings[p];
          if (!rawTime) continue;
          const [hh, min] = rawTime.split(":").map(Number);
          const target = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, min, 0, 0);

          if (target.getTime() > now) {
            return alarmManager.add({
              date: target,
              ignoreTimezone: true,
              data: {
                prayer: p,
                time: rawTime
              }
            });
          }
        }
      }
    }).catch(() => {});
  }

  function quitAlert() {
    if (stopTimer) clearTimeout(stopTimer);
    if (adhanAudio) {
      adhanAudio.pause();
      adhanAudio.currentTime = 0;
    }
    window.close();
    // Fallback if alarm.html was loaded via client.navigate() while app was open
    window.location.replace("/index.html");
  }

  // 3. Press OK (Enter) or Back (Backspace / Escape) to quit
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === "Backspace" || e.key === "Escape") {
      e.preventDefault();
      quitAlert();
    }
  });
});