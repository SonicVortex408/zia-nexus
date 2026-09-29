// Constant-velocity Kalman filter, one instance per axis.
export class Kalman1D {
  constructor({ q = 2e4, r = 2500 } = {}) {
    this.q = q;
    this.r = r;
    this.ready = false;
  }

  update(z, t) {
    if (!this.ready) {
      Object.assign(this, { x: z, v: 0, p00: this.r, p01: 0, p11: 1e4, t, ready: true });
      return z;
    }
    const dt = Math.max((t - this.t) / 1000, 0.001);
    this.t = t;

    // predict
    this.x += this.v * dt;
    const p00 = this.p00 + 2 * dt * this.p01 + dt * dt * this.p11 + (this.q * dt ** 3) / 3;
    const p01 = this.p01 + dt * this.p11 + (this.q * dt * dt) / 2;
    const p11 = this.p11 + this.q * dt;

    // correct (position measured only)
    const s = p00 + this.r;
    const k0 = p00 / s;
    const k1 = p01 / s;
    const y = z - this.x;
    this.x += k0 * y;
    this.v += k1 * y;
    this.p00 = (1 - k0) * p00;
    this.p01 = (1 - k0) * p01;
    this.p11 = p11 - k1 * p01;
    return this.x;
  }

  reset() {
    this.ready = false;
  }
}

const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

// 2D smoother with blink/outlier gating: a big jump is held back until
// `confirmSamples` consecutive samples agree, so real saccades still get through.
export class GazeSmoother {
  constructor({ q, r, jumpPx = 300, confirmSamples = 3 } = {}) {
    this.kx = new Kalman1D({ q, r });
    this.ky = new Kalman1D({ q, r });
    this.jumpPx = jumpPx;
    this.confirmSamples = confirmSamples;
    this.pending = [];
    this.last = null;
  }

  update(x, y, t) {
    if (this.last) {
      const d = Math.hypot(x - this.last.x, y - this.last.y);
      if (d > this.jumpPx) {
        this.pending.push({ x, y });
        if (this.pending.length > this.confirmSamples) this.pending.shift();
        if (this.pending.length < this.confirmSamples) return { ...this.last };
        const mx = avg(this.pending.map((p) => p.x));
        const my = avg(this.pending.map((p) => p.y));
        const agree = this.pending.every((p) => Math.hypot(p.x - mx, p.y - my) < this.jumpPx / 2);
        if (!agree) return { ...this.last };
        this.kx.reset();
        this.ky.reset();
        this.pending = [];
      } else {
        this.pending = [];
      }
    }
    this.last = { x: this.kx.update(x, t), y: this.ky.update(y, t) };
    return { ...this.last };
  }

  reset() {
    this.kx.reset();
    this.ky.reset();
    this.pending = [];
    this.last = null;
  }
}
