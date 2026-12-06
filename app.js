document.addEventListener("DOMContentLoaded", () => {
  let currentScreen = "";
  let navItems = [];
  let currentIndex = 0;
  let dateOffset = 0;
  let dialogOpen = false;
  let prevSoftkeys = { left: "", center: "SELECT", right: "" };
  let lastRenderedDayData = null;
  let lastClockDateKey = "";
  let lastHighlightSignature = "";

  const screens = {
    main: document.getElementById("main-screen"),
    settings: document.getElementById("settings-screen")
  };

  const ui = {
    groupCity: document.getElementById("group-city"),
    groupCalc: document.getElementById("group-calc"),
    groupAsr: document.getElementById("group-asr"),
    groupNotif: document.getElementById("group-notif"),
    groupAdhan: document.getElementById("group-adhan"),
    calcMethod: document.getElementById("calc-method"),
    asrSchool: document.getElementById("asr-school"),
    cityInput: document.getElementById("city-input"),
    notifSelect: document.getElementById("notif-select"),
    adhanSelect: document.getElementById("adhan-select"),
    prayerList: document.getElementById("prayer-list"),
    dateGregorian: document.getElementById("date-gregorian"),
    dateHijri: document.getElementById("date-hijri"),
    dialogBackdrop: document.getElementById("kai-dialog-backdrop"),
    dialogTitle: document.getElementById("kai-dialog-title"),
    dialogMessage: document.getElementById("kai-dialog-message"),
    skLeft: document.getElementById("left"),
    skCenter: document.getElementById("center"),
    skRight: document.getElementById("right")
  };

  // Register Service Worker and explicitly subscribe to KaiOS 3.1 system messages
  function ensureSystemMessageSubscriptions() {
    if (!("serviceWorker" in navigator)) return Promise.resolve();
    return navigator.serviceWorker.register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        if (!reg.systemMessageManager) return;
        return Promise.all([
          reg.systemMessageManager.subscribe("alarm").catch(() => {}),
          reg.systemMessageManager.subscribe("boot").catch(() => {}),
          reg.systemMessageManager.subscribe("timechange").catch(() => {})
        ]);
      })
      .catch(() => {});
  }

  ensureSystemMessageSubscriptions();

  // Request notification permission for lock-screen/status-bar fallback
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }

  // Release native focus immediately after picking a dropdown option
  [ui.calcMethod, ui.asrSchool, ui.notifSelect, ui.adhanSelect].forEach((sel) => {
    if (sel) {
      sel.addEventListener("change", () => sel.blur());
    }
  });

  function setSoftkeys(left, center, right) {
    if (ui.skLeft) ui.skLeft.innerText = left;
    if (ui.skCenter) ui.skCenter.innerText = center;
    if (ui.skRight) ui.skRight.innerText = right;
  }

  function showDialog(message, title = "KaiSalah") {
    if (!ui.dialogBackdrop) return;
    if (!dialogOpen) {
      prevSoftkeys = {
        left: ui.skLeft ? ui.skLeft.innerText : "",
        center: ui.skCenter ? ui.skCenter.innerText : "",
        right: ui.skRight ? ui.skRight.innerText : ""
      };
    }
    dialogOpen = true;
    if (ui.dialogTitle) ui.dialogTitle.innerText = title;
    if (ui.dialogMessage) ui.dialogMessage.innerText = message;
    ui.dialogBackdrop.hidden = false;
    setSoftkeys("", "OK", "");
  }

  function closeDialog() {
    if (!dialogOpen || !ui.dialogBackdrop) return;
    dialogOpen = false;
    ui.dialogBackdrop.hidden = true;
    setSoftkeys(prevSoftkeys.left, prevSoftkeys.center, prevSoftkeys.right);
  }

  function syncOptionSelectorsFromStorage() {
    if (ui.notifSelect) {
      ui.notifSelect.value = localStorage.getItem("notifEnabled") !== "false" ? "true" : "false";
    }
    if (ui.adhanSelect) {
      ui.adhanSelect.value = localStorage.getItem("adhanEnabled") !== "false" ? "true" : "false";
    }
  }

  function formatDateKey(dateObj) {
    const dd = String(dateObj.getDate()).padStart(2, "0");
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const yyyy = dateObj.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  function getTargetDateObj(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d;
  }

  // Mirror schedule to IndexedDB so sw.js can recover alarms after a phone reboot
  function syncToIndexedDB(cacheMap, isNotifOn) {
    if (!("indexedDB" in window)) return;
    const req = indexedDB.open("KaiSalahDB", 1);
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore("state");
    };
    req.onsuccess = (e) => {
      const db = e.target.result;
      const tx = db.transaction("state", "readwrite");
      const store = tx.objectStore("state");
      store.put(cacheMap, "prayerCache");
      store.put(isNotifOn, "notifEnabled");
    };
  }

  function getCachedSchedule() {
    try {
      return JSON.parse(localStorage.getItem("prayerCache") || "{}");
    } catch (_) {
      return {};
    }
  }

  // Schedule or clear next prayer alarm based on toggle state
  function syncPrayerAlarm() {
    const alarmManager = navigator.b2g && navigator.b2g.alarmManager;
    if (!alarmManager) return;

    ensureSystemMessageSubscriptions()
      .then(() => alarmManager.getAll())
      .then((alarms) => {
        alarms.forEach((a) => alarmManager.remove(a.id));

        if (localStorage.getItem("notifEnabled") === "false") return;

        const cache = getCachedSchedule();
        const prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
        const now = Date.now() + 2000;

        for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
          const d = getTargetDateObj(dayOffset);
          const key = formatDateKey(d);
          const dayData = cache[key];
          if (!dayData || !dayData.timings) continue;

          for (const p of prayers) {
            const rawTime = dayData.timings[p];
            if (!rawTime) continue;
            const [hh, mm] = rawTime.split(":").map(Number);
            const target = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0, 0);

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

  function initApp() {
    if (localStorage.getItem("calcMethod")) {
      ui.calcMethod.value = localStorage.getItem("calcMethod");
      ui.asrSchool.value = localStorage.getItem("asrSchool");
    }
    syncOptionSelectorsFromStorage();

    const savedAddress = localStorage.getItem("locAddress");
    if (savedAddress) {
      ui.cityInput.value = savedAddress;
      showScreen("main");
      loadData(false);
    } else {
      showScreen("settings");
    }
  }

  function updateSettingsSoftkeys() {
    const hasSavedCity = Boolean(localStorage.getItem("locAddress"));
    const centerLabel = document.activeElement === ui.cityInput ? "DONE" : "SELECT";
    setSoftkeys(hasSavedCity ? "Back" : "", centerLabel, "Save");
  }

  if (ui.cityInput) {
    ui.cityInput.addEventListener("focus", updateSettingsSoftkeys);
    ui.cityInput.addEventListener("blur", () => {
      if (currentScreen === "settings" && !dialogOpen) {
        updateSettingsSoftkeys();
      }
    });
  }

  function showScreen(screenName) {
    currentScreen = screenName;
    screens.main.style.display = screenName === "main" ? "flex" : "none";
    screens.settings.style.display = screenName === "settings" ? "flex" : "none";

    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }

    if (screenName === "main") {
      setSoftkeys(dateOffset !== 0 ? "Today" : "", "RELOAD", "Settings");
      navItems = [];
    } else {
      setupNavigation();
      updateSettingsSoftkeys();
    }
  }

  function setupNavigation() {
    navItems = [
      ui.groupCity,
      ui.groupCalc,
      ui.groupAsr,
      ui.groupNotif,
      ui.groupAdhan
    ].filter(Boolean);
    currentIndex = 0;
    updateHighlight();
  }

  function updateHighlight() {
    navItems.forEach((el) => el.classList.remove("is-focused"));
    const active = navItems[currentIndex];
    if (active) {
      active.classList.add("is-focused");
      active.scrollIntoView({ block: "nearest" });
      updateSettingsSoftkeys();
    }
  }

  function cancelSettings() {
    if (!localStorage.getItem("locAddress")) return false;
    // Restore saved choices if user backed out without saving
    if (localStorage.getItem("calcMethod")) {
      ui.calcMethod.value = localStorage.getItem("calcMethod");
      ui.asrSchool.value = localStorage.getItem("asrSchool");
    }
    syncOptionSelectorsFromStorage();
    showScreen("main");
    return true;
  }

  function saveSettings() {
    if (document.activeElement === ui.cityInput) {
      ui.cityInput.blur();
    }
    const city = ui.cityInput.value.trim();
    if (!city) {
      showDialog("Please type a location.", "Missing Location");
      return;
    }

    const notifEnabled = ui.notifSelect ? ui.notifSelect.value !== "false" : true;
    const adhanEnabled = ui.adhanSelect ? ui.adhanSelect.value !== "false" : true;

    localStorage.setItem("calcMethod", ui.calcMethod.value);
    localStorage.setItem("asrSchool", ui.asrSchool.value);
    localStorage.setItem("locAddress", city);
    localStorage.setItem("notifEnabled", String(notifEnabled));
    localStorage.setItem("adhanEnabled", String(adhanEnabled));

    syncToIndexedDB(getCachedSchedule(), notifEnabled);

    dateOffset = 0;
    showScreen("main");
    loadData(true);
  }

  document.addEventListener("keydown", (e) => {
    // 0. Modal dialog captures all navigation keys until dismissed
    if (dialogOpen) {
      if (e.key === "Enter" || e.key === "Backspace" || e.key === "Escape") {
        e.preventDefault();
        closeDialog();
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "SoftLeft", "SoftRight"].includes(e.key)) {
        e.preventDefault();
      }
      return;
    }

    // 1. Handle active text typing in city-input
    if (document.activeElement === ui.cityInput) {
      if (e.key === "SoftRight") {
        e.preventDefault();
        saveSettings();
        return;
      }
      if (e.key === "Enter" || e.key === "ArrowUp" || e.key === "ArrowDown") {
        ui.cityInput.blur();
        if (e.key === "Enter") {
          e.preventDefault();
          return;
        }
      } else {
        return;
      }
    }

    // 2. Release select focus on arrow navigation
    if (document.activeElement && document.activeElement.tagName === "SELECT") {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        document.activeElement.blur();
      }
    }

    // 3. Main Screen Controls
    if (currentScreen === "main") {
      if (e.key === "Enter") {
        e.preventDefault();
        loadData(true);
      } else if (e.key === "SoftRight") {
        e.preventDefault();
        showScreen("settings");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        dateOffset--;
        loadData(false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        dateOffset++;
        loadData(false);
      } else if (e.key === "SoftLeft") {
        e.preventDefault();
        if (dateOffset !== 0) {
          dateOffset = 0;
          loadData(false);
        }
      }
      // TODO: Remove temporary # test trigger before release
      else if (e.key === "#") {
        e.preventDefault();
        const alarmManager = navigator.b2g && navigator.b2g.alarmManager;
        if (!alarmManager) {
          showDialog("Alarm Manager is not supported in this browser.", "Test Alarm");
          return;
        }
        const cache = getCachedSchedule();
        const todayKey = formatDateKey(new Date());
        const fajrTime = (cache[todayKey] && cache[todayKey].timings && cache[todayKey].timings.Fajr) || "05:30";

        navigator.serviceWorker.ready
          .then((reg) => {
            if (!reg.systemMessageManager) {
              throw new Error("systemMessageManager not available");
            }
            return reg.systemMessageManager.subscribe("alarm");
          })
          .then(() => alarmManager.getAll())
          .then((alarms) => {
            alarms.forEach((a) => alarmManager.remove(a.id));
            return alarmManager.add({
              date: new Date(Date.now() + 5000),
              ignoreTimezone: true,
              data: {
                prayer: "Fajr",
                time: fajrTime
              }
            });
          })
          .then(() => {
            showDialog("Test Fajr alarm set for 5 seconds.", "Test Alarm");
          })
          .catch((err) => {
            showDialog("Failed: " + (err && err.message ? err.message : err), "Test Alarm");
          });
      }
      return;
    }

    // 4. Settings Screen Vertical List Navigation
    if (navItems.length === 0) return;
    const activeGroup = navItems[currentIndex];

    if (e.key === "ArrowUp") {
      e.preventDefault();
      currentIndex = (currentIndex - 1 + navItems.length) % navItems.length;
      updateHighlight();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      currentIndex = (currentIndex + 1) % navItems.length;
      updateHighlight();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const control = activeGroup.querySelector("input, select");
      if (control) {
        control.focus();
        control.click();
      }
    } else if (e.key === "SoftRight") {
      e.preventDefault();
      saveSettings();
    } else if (e.key === "SoftLeft" || e.key === "Backspace" || e.key === "Escape") {
      if (currentScreen === "settings" && cancelSettings()) {
        e.preventDefault();
      }
    }
  });

  // Bulk fetch current + next month so alarms work offline for ~60 days
  function fetchMonthlyCache(address, method, school) {
    const now = new Date();
    const m1 = now.getMonth() + 1;
    const y1 = now.getFullYear();

    const nextMonthDate = new Date(y1, now.getMonth() + 1, 1);
    const m2 = nextMonthDate.getMonth() + 1;
    const y2 = nextMonthDate.getFullYear();

    const url1 = `https://api.aladhan.com/v1/calendarByAddress/${y1}/${m1}?address=${encodeURIComponent(address)}&method=${method}&school=${school}`;
    const url2 = `https://api.aladhan.com/v1/calendarByAddress/${y2}/${m2}?address=${encodeURIComponent(address)}&method=${method}&school=${school}`;

    return Promise.all([fetch(url1).then((r) => r.json()), fetch(url2).then((r) => r.json())]).then(
      ([res1, res2]) => {
        if (res1.code !== 200 || !Array.isArray(res1.data)) {
          throw new Error("Invalid location or API error");
        }
        const cache = {};
        const combined = [...res1.data, ...(Array.isArray(res2.data) ? res2.data : [])];

        combined.forEach((dayObj) => {
          const cleanTimings = {};
          ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach((p) => {
            cleanTimings[p] = (dayObj.timings[p] || "").split(" ")[0];
          });
          cache[dayObj.date.gregorian.date] = {
            timings: cleanTimings,
            date: {
              readable: dayObj.date.readable,
              hijri: dayObj.date.hijri
            }
          };
        });

        localStorage.setItem("prayerCache", JSON.stringify(cache));
        syncToIndexedDB(cache, localStorage.getItem("notifEnabled") !== "false");
        return cache;
      }
    );
  }

  function loadData(forceRefresh) {
    if (ui.skLeft) ui.skLeft.innerText = dateOffset !== 0 ? "Today" : "";

    const targetDate = getTargetDateObj(dateOffset);
    const dateKey = formatDateKey(targetDate);
    const cache = getCachedSchedule();

    if (!forceRefresh && cache[dateKey]) {
      renderData(cache[dateKey]);
      syncPrayerAlarm();
      return;
    }

    ui.prayerList.innerHTML = "";
    lastRenderedDayData = null;
    lastClockDateKey = "";
    lastHighlightSignature = "";
    const prayers = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
    prayers.forEach((prayer) => {
      const li = document.createElement("li");
      li.className = "kai-list-row is-compact";
      li.innerHTML = `<div class="kai-list-row-text"><div class="prayer-name-wrap"><span class="kai-list-row-primary prayer-name">${prayer}</span></div></div><strong class="kai-list-row-primary prayer-time">--:--</strong>`;
      ui.prayerList.appendChild(li);
    });

    const method = localStorage.getItem("calcMethod") || "2";
    const school = localStorage.getItem("asrSchool") || "0";
    const address = localStorage.getItem("locAddress");

    fetchMonthlyCache(address, method, school)
      .then((newCache) => {
        if (newCache[dateKey]) {
          renderData(newCache[dateKey]);
        }
        syncPrayerAlarm();
      })
      .catch(() => {
        showDialog("Failed to load prayer times. Check your internet connection or location.", "Connection Error");
      });
  }

  function parseMinutes(rawTime) {
    if (!rawTime) return null;
    const parts = rawTime.split(":").map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
    return parts[0] * 60 + parts[1];
  }

  function getPrayerHighlightState(cache, currentDayData) {
    if (Math.abs(dateOffset) > 1) {
      return { current: null, next: null, ending: null };
    }

    const todayKey = formatDateKey(new Date());
    const todayData = cache[todayKey] || (dateOffset === 0 ? currentDayData : null);
    if (!todayData || !todayData.timings) {
      return { current: null, next: null, ending: null };
    }

    const todayTimings = todayData.timings;
    const fajr = parseMinutes(todayTimings.Fajr);
    const sunrise = parseMinutes(todayTimings.Sunrise);
    const dhuhr = parseMinutes(todayTimings.Dhuhr);
    const asr = parseMinutes(todayTimings.Asr);
    const maghrib = parseMinutes(todayTimings.Maghrib);
    const isha = parseMinutes(todayTimings.Isha);

    if ([fajr, sunrise, dhuhr, asr, maghrib, isha].some((v) => v === null)) {
      return { current: null, next: null, ending: null };
    }

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    if (nowMinutes < fajr) {
      if (dateOffset === -1) return { current: "Isha", next: null, ending: null };
      if (dateOffset === 0) return { current: null, next: "Fajr", ending: null };
      return { current: null, next: null, ending: null };
    }
    if (nowMinutes >= isha) {
      if (dateOffset === 0) return { current: "Isha", next: null, ending: null };
      if (dateOffset === 1) return { current: null, next: "Fajr", ending: null };
      return { current: null, next: null, ending: null };
    }

    if (dateOffset !== 0) {
      return { current: null, next: null, ending: null };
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

  function renderData(dayData) {
    ui.prayerList.innerHTML = "";
    lastRenderedDayData = dayData;
    lastClockDateKey = formatDateKey(new Date());

    const timings = dayData.timings;
    const date = dayData.date;

    const cleanHijriMonth = date.hijri.month.en
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[ʿʾ]/g, "")
      .toLowerCase()
      .replace(/(^|[\s-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());

    const hijriDay = Number(date.hijri.day) || date.hijri.day;

    let offsetText = "";
    let estimateText = "";
    if (dateOffset !== 0) {
      const sign = dateOffset > 0 ? "+" : "";
      const dayLabel = Math.abs(dateOffset) === 1 ? "Day" : "Days";
      offsetText = ` (${sign}${dateOffset} ${dayLabel})`;
      estimateText = " (est.)";
    }

    ui.dateGregorian.innerText = date.readable + offsetText;
    ui.dateHijri.innerText = `${hijriDay} ${cleanHijriMonth} ${date.hijri.year}${estimateText}`;

    const prayers = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
    const state = getPrayerHighlightState(getCachedSchedule(), dayData);
    lastHighlightSignature = `${state.current || ""}|${state.ending || ""}|${state.next || ""}`;

    prayers.forEach((prayer) => {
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
      ui.prayerList.appendChild(li);
    });
  }

  function refreshLiveHighlights() {
    if (currentScreen !== "main" || !lastRenderedDayData) return;

    const todayKey = formatDateKey(new Date());
    if (todayKey !== lastClockDateKey) {
      loadData(false);
      return;
    }

    const state = getPrayerHighlightState(getCachedSchedule(), lastRenderedDayData);
    const sig = `${state.current || ""}|${state.ending || ""}|${state.next || ""}`;
    if (sig !== lastHighlightSignature) {
      renderData(lastRenderedDayData);
    }
  }

  setInterval(refreshLiveHighlights, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      refreshLiveHighlights();
    }
  });

  initApp();
});