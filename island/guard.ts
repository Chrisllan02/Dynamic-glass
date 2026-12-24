declare global {
  var __dynamicGlassGate: { host: HTMLElement | null; shadow: ShadowRoot | null } | undefined;
}

(() => {
  const gate: NonNullable<typeof globalThis.__dynamicGlassGate> = { host: null, shadow: null };
  globalThis.__dynamicGlassGate = gate;

  const clone = (event: Event): Event | null => {
    if (event.type === 'keydown' || event.type === 'keyup' || event.type === 'keypress') {
      const key = event as KeyboardEvent;
      return new KeyboardEvent(key.type, {
        key: key.key,
        code: key.code,
        location: key.location,
        repeat: key.repeat,
        isComposing: key.isComposing,
        ctrlKey: key.ctrlKey,
        shiftKey: key.shiftKey,
        altKey: key.altKey,
        metaKey: key.metaKey,
        keyCode: key.keyCode,
        which: key.which,
        bubbles: true,
        cancelable: true,
        composed: false,
      });
    }
    if (event.type !== 'input') return null;
    const input = event as InputEvent;
    return new InputEvent('input', {
      data: input.data,
      inputType: input.inputType,
      isComposing: input.isComposing,
      bubbles: true,
      composed: false,
    });
  };

  const held = new Set<string>();

  const hold = (event: Event) => {
    if (!event.isTrusted) return;
    const released = event.type === 'keyup' && held.delete((event as KeyboardEvent).code);
    if (!gate.host || event.target !== gate.host) {
      if (released) event.stopImmediatePropagation();
      return;
    }
    if (event.type === 'keydown') held.add((event as KeyboardEvent).code);
    event.stopImmediatePropagation();
    const target = gate.shadow?.activeElement;
    if (!target) return;
    const copy = clone(event);
    if (copy && !target.dispatchEvent(copy)) event.preventDefault();
  };

  [
    'keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'compositionstart', 'compositionupdate',
    'compositionend', 'paste', 'copy', 'cut',
  ].forEach((name) => window.addEventListener(name, hold, true));
})();

export {};
