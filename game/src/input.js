// Starfall Prospector — keyboard and mouse. WASD or arrows thrust the ship,
// E mines, a click scans a planet, Enter launches and R flies again.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.click = null;
    this.onKey = null;
    this.onClick = null;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.key.toLowerCase());
        if (this.onKey) this.onKey(event.key.toLowerCase());
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (this.onClick) this.onClick(this.click);
    });
  }

  /** The thrust vector from the keys held down, each axis -1, 0 or 1. */
  thrust() {
    const k = this.keys;
    const x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    const y = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    return { x, y, mine: k.has('e') };
  }
}
