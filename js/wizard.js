(function (global) {
  "use strict";

  const shared = global.DND_WIZARD_SHARED;
  const stepsMap = global.DND_WIZARD_STEPS || {};
  const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((id) => stepsMap[id]).filter(Boolean);

  global.DND_WIZARD = {
    esc: shared.esc,
    steps,
  };
})(window);
