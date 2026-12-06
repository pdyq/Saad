(function (global) {
  "use strict";

  function ensureSystemMessageSubscriptions() {
    if (!("serviceWorker" in global.navigator)) return Promise.resolve();
    return global.navigator.serviceWorker.register("/sw.js")
      .then(() => global.navigator.serviceWorker.ready)
      .then((registration) => {
        if (!registration.systemMessageManager) return;
        return Promise.all([
          registration.systemMessageManager.subscribe("alarm").catch(() => {}),
          registration.systemMessageManager.subscribe("boot").catch(() => {}),
          registration.systemMessageManager.subscribe("timechange").catch(() => {})
        ]);
      })
      .catch(() => {});
  }

  function requestNotificationPermission() {
    if ("Notification" in global && global.Notification.permission === "default") {
      global.Notification.requestPermission().catch(() => {});
    }
  }

  global.KaiSalahServiceWorker = {
    ensureSystemMessageSubscriptions,
    requestNotificationPermission
  };
})(window);
