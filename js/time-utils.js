(function (global) {
  "use strict";

  const KaiSalahTime = {
    formatDateKey(dateObj) {
      const dd = String(dateObj.getDate()).padStart(2, "0");
      const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
      const yyyy = dateObj.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    },

    getTargetDateObj(offset) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return d;
    },

    parseMinutes(rawTime) {
      if (!rawTime) return null;
      const parts = rawTime.split(":").map(Number);
      if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
        return null;
      }
      return parts[0] * 60 + parts[1];
    },

    getNowMinutes(dateObj) {
      return dateObj.getHours() * 60 + dateObj.getMinutes();
    },

    cleanHijriMonth(rawMonth) {
      return rawMonth
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[ʿʾ]/g, "")
        .toLowerCase()
        .replace(/(^|[\s-])([a-z])/g, (_, separator, character) => {
          return separator + character.toUpperCase();
        });
    }
  };

  global.KaiSalahTime = KaiSalahTime;
})(window);
