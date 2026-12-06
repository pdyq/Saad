self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  const subscribeMessages =
    self.registration && self.registration.systemMessageManager
      ? Promise.all([
          self.registration.systemMessageManager.subscribe("alarm").catch(() => {}),
          self.registration.systemMessageManager.subscribe("boot").catch(() => {}),
          self.registration.systemMessageManager.subscribe("timechange").catch(() => {})
        ])
      : Promise.resolve();

  event.waitUntil(Promise.all([self.clients.claim(), subscribeMessages]));
});

function readIndexedDBState() {
  return new Promise((resolve) => {
    if (!("indexedDB" in self)) return resolve({});
    const req = indexedDB.open("KaiSalahDB", 1);
    req.onerror = () => resolve({});
    req.onsuccess = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("state")) return resolve({});
      const tx = db.transaction("state", "readonly");
      const store = tx.objectStore("state");
      const cacheReq = store.get("prayerCache");
      const notifReq = store.get("notifEnabled");
      tx.oncomplete = () => {
        resolve({
          prayerCache: cacheReq.result || {},
          notifEnabled: notifReq.result !== false
        });
      };
      tx.onerror = () => resolve({});
    };
  });
}

function recoverNextAlarmInBackground() {
  const alarmManager = self.navigator && self.navigator.b2g && self.navigator.b2g.alarmManager;
  if (!alarmManager) return Promise.resolve();

  return Promise.all([alarmManager.getAll(), readIndexedDBState()])
    .then(([alarms, state]) => {
      alarms.forEach((a) => alarmManager.remove(a.id));
      if (!state.notifEnabled) return;

      const prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
      const now = Date.now() + 2000;

      for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
        const d = new Date();
        d.setDate(d.getDate() + dayOffset);
        const dd = String(d.getDate()).padStart(2, "0");
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        const yyyy = d.getFullYear();
        const key = `${dd}-${mm}-${yyyy}`;
        const dayData = state.prayerCache[key];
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
    })
    .catch(() => {});
}

function openOrNavigateAlert(alarmUrl) {
  return self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((windowClients) => {
      if (windowClients.length > 0) {
        const client = windowClients[0];
        return client.navigate(alarmUrl).then(() => client.focus());
      }
      return self.clients.openWindow(alarmUrl);
    })
    .catch(() => self.clients.openWindow(alarmUrl));
}

self.addEventListener("systemmessage", (event) => {
  if (event.name === "alarm") {
    let raw = {};
    if (event.data) {
      try {
        raw = typeof event.data.json === "function" ? event.data.json() : (event.data.data || event.data);
      } catch (_) {
        raw = event.data.data || {};
      }
    }

    // Unwrap nested .data property from KaiOS 3.1 SystemMessageEvent payload
    const payload = raw && raw.data && typeof raw.data === "object" ? raw.data : raw;
    const prayerName = payload.prayer || "Prayer";
    const prayerTime = payload.time || "";
    const alarmUrl = `/alarm.html?prayer=${encodeURIComponent(prayerName)}&time=${encodeURIComponent(prayerTime)}`;

    const showBackupNotif =
      self.registration && typeof self.registration.showNotification === "function"
        ? self.registration
            .showNotification(`${prayerName} ${prayerTime}`.trim(), {
              body: `It is time for ${prayerName}`,
              icon: "/icons/icon-112.png",
              tag: "kaisalah-prayer",
              data: { url: alarmUrl }
            })
            .catch(() => {})
        : Promise.resolve();

    event.waitUntil(Promise.all([openOrNavigateAlert(alarmUrl), showBackupNotif]));
  } else if (event.name === "boot" || event.name === "timechange") {
    event.waitUntil(recoverNextAlarmInBackground());
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const alarmUrl = (event.notification.data && event.notification.data.url) || "/alarm.html";
  event.waitUntil(openOrNavigateAlert(alarmUrl));
});