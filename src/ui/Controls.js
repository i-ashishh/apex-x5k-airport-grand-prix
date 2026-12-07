export class Controls {
  constructor(eventManager) {
    this.events = eventManager;
    this.keys = new Set();
    this.touch = { throttle: 0, brake: 0, left: 0, right: 0, handbrake: false, overboost: false };
    this.gamepadDeadzone = 0.12;
    this.state = { throttle: 0, brake: 0, steer: 0, handbrake: false, overboost: false };
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (code === 'KeyC') this.events.emit('input:camera');
        if (code === 'KeyR') this.events.emit('input:reset');
        if (code === 'KeyP' || code === 'Escape') this.events.emit('input:pause');
        if (code === 'ShiftLeft' || code === 'ShiftRight') this.events.emit('input:upshift');
        if (code === 'ControlLeft' || code === 'ControlRight') this.events.emit('input:downshift');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.resetTouch();
    });
  }

  resetTouch() {
    this.touch.throttle = 0;
    this.touch.brake = 0;
    this.touch.left = 0;
    this.touch.right = 0;
    this.touch.handbrake = false;
    this.touch.overboost = false;
  }

  setDeadzone(dz) {
    this.gamepadDeadzone = Math.max(0.02, Math.min(0.4, dz));
  }

  poll() {
    let throttle = (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ? 1 : 0;
    let brake = (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ? 1 : 0;
    let steerLeft = (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ? 1 : 0;
    let steerRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ? 1 : 0;
    let handbrake = this.keys.has('Space') || this.touch.handbrake;
    let overboost = this.keys.has('KeyN') || this.touch.overboost;

    throttle = Math.max(throttle, this.touch.throttle);
    brake = Math.max(brake, this.touch.brake);
    steerLeft = Math.max(steerLeft, this.touch.left);
    steerRight = Math.max(steerRight, this.touch.right);

    let steer = steerRight - steerLeft;

    // Browser Gamepad API polling
    if (navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads && pads[0];
      if (pad) {
        const rawAxis = pad.axes[0] || 0;
        if (Math.abs(rawAxis) > this.gamepadDeadzone) {
          const norm = (Math.abs(rawAxis) - this.gamepadDeadzone) / (1 - this.gamepadDeadzone);
          steer = Math.sign(rawAxis) * norm;
        }
        if (pad.buttons[7] && pad.buttons[7].value > 0.05) throttle = Math.max(throttle, pad.buttons[7].value);
        if (pad.buttons[6] && pad.buttons[6].value > 0.05) brake = Math.max(brake, pad.buttons[6].value);
        if (pad.buttons[0] && pad.buttons[0].pressed) handbrake = true;
        if (pad.buttons[1] && pad.buttons[1].pressed) overboost = true;
      }
    }

    this.state.throttle = throttle;
    this.state.brake = brake;
    this.state.steer = Math.max(-1, Math.min(1, steer));
    this.state.handbrake = handbrake;
    this.state.overboost = overboost;
    return this.state;
  }
}
