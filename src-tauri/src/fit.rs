//! Rebuilds a picture as thousands of soft ellipses ("shapes") that are pure numbers, no pixels.
//! Every pixel of the result is the weighted average of the shapes that cover it:
//!   weight = strength * (1 - d²)⁴, where d is 0 in the middle of the ellipse and 1 at its rim.
//! The numbers are found by gradient descent (Adam) against the picture.

use std::thread;

const N: usize = 9; // x, y, angle, ln r1, ln r2, ln strength, red, green, blue
type Shape = [f32; N];
const BASE: f32 = 1e-4; // strength of the big background shapes that leave no pixel empty

struct Rng(u64);
impl Rng {
    fn next(&mut self) -> f32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 40) as f32 / (1u64 << 24) as f32
    }
}

fn blur(a: &[f32], w: usize, h: usize, r: usize) -> Vec<f32> {
    let pass = |a: &[f32], n: usize, m: usize, step: usize, line: usize| {
        let mut out = vec![0.; a.len()];
        for j in 0..m {
            let at = |i: isize| a[j * line + i.clamp(0, n as isize - 1) as usize * step];
            let mut sum: f32 = (-(r as isize)..=r as isize).map(at).sum();
            for i in 0..n {
                out[j * line + i * step] = sum / (2 * r + 1) as f32;
                sum += at((i + r + 1) as isize) - at(i as isize - r as isize);
            }
        }
        out
    };
    let mut a = a.to_vec();
    for _ in 0..2 {
        a = pass(&a, w, h, 1, w);
        a = pass(&a, h, w, w, 1);
    }
    a
}

/// Calls `f(pixel index, dx, dy)` rows; `span(y)` gives the covered x range of a shape on a row.
struct Ellipse {
    c: f32,
    s: f32,
    i1: f32,
    i2: f32,
    a: f32,
    b: f32,
    k: f32,
    hy: f32,
}
impl Ellipse {
    fn new(p: &Shape) -> Self {
        let (s, c) = p[2].sin_cos();
        let (i1, i2) = ((-p[3]).exp(), (-p[4]).exp());
        let (q1, q2) = (i1 * i1, i2 * i2);
        Ellipse {
            c, s, i1, i2,
            a: c * c * q1 + s * s * q2,
            b: c * s * (q1 - q2),
            k: s * s * q1 + c * c * q2,
            hy: ((s / i1).powi(2) + (c / i2).powi(2)).sqrt(),
        }
    }
    fn rows(&self, y: f32, from: usize, to: usize) -> (usize, usize) {
        let lo = (y - self.hy).ceil().max(from as f32);
        let hi = (y + self.hy).floor().min(to as f32 - 1.);
        if hi < lo { (0, 0) } else { (lo as usize, hi as usize + 1) }
    }
    fn span(&self, x: f32, dy: f32, w: usize) -> (usize, usize) {
        let b = self.b * dy;
        let disc = b * b - self.a * (self.k * dy * dy - 1.);
        if disc <= 0. { return (0, 0); }
        let (mid, half) = (x - b / self.a, disc.sqrt() / self.a);
        let (lo, hi) = ((mid - half).ceil().max(0.), (mid + half).floor().min(w as f32 - 1.));
        if hi < lo { (0, 0) } else { (lo as usize, hi as usize + 1) }
    }
}

/// Adds up strength-weighted colors and weights for rows from..to.
fn draw(shapes: &[Shape], w: usize, from: usize, to: usize, out: &mut [[f32; 4]]) {
    out.fill([0., 0., 0., 1e-9]);
    for p in shapes {
        let e = Ellipse::new(p);
        let amp = p[5].exp();
        let (y0, y1) = e.rows(p[1], from, to);
        for y in y0..y1 {
            let dy = y as f32 - p[1];
            let (x0, x1) = e.span(p[0], dy, w);
            let row = &mut out[(y - from) * w + x0..][..x1 - x0];
            for (i, o) in row.iter_mut().enumerate() {
                let dx = (x0 + i) as f32 - p[0];
                let (u, v) = ((e.c * dx + e.s * dy) * e.i1, (e.c * dy - e.s * dx) * e.i2);
                let q = (1. - u * u - v * v).max(0.);
                let g = amp * (q * q) * (q * q);
                o[0] += g * p[6];
                o[1] += g * p[7];
                o[2] += g * p[8];
                o[3] += g;
            }
        }
    }
}

/// d: per pixel (error / weight) for r, g, b and (error · color) / weight.
fn gradient(p: &Shape, w: usize, h: usize, d: &[[f32; 4]]) -> Shape {
    let e = Ellipse::new(p);
    let amp = p[5].exp();
    let mut g = [0f32; N];
    let (y0, y1) = e.rows(p[1], 0, h);
    for y in y0..y1 {
        let dy = y as f32 - p[1];
        let (x0, x1) = e.span(p[0], dy, w);
        for (i, d) in d[y * w + x0..][..x1 - x0].iter().enumerate() {
            let dx = (x0 + i) as f32 - p[0];
            let (a, b) = (e.c * dx + e.s * dy, e.c * dy - e.s * dx);
            let (u, v) = (a * e.i1, b * e.i2);
            let q = (1. - u * u - v * v).max(0.);
            let q3 = amp * q * q * q;
            let wt = q3 * q;
            let dw = d[0] * p[6] + d[1] * p[7] + d[2] * p[8] - d[3];
            let dd = -8. * dw * q3; // includes the 2 from d(d²)
            g[0] -= dd * (u * e.i1 * e.c - v * e.i2 * e.s);
            g[1] -= dd * (u * e.i1 * e.s + v * e.i2 * e.c);
            g[2] += dd * (u * e.i1 * b - v * e.i2 * a);
            g[3] -= dd * u * u;
            g[4] -= dd * v * v;
            g[5] += dw * wt;
            g[6] += d[0] * wt;
            g[7] += d[1] * wt;
            g[8] += d[2] * wt;
        }
    }
    g
}

/// rgba: w*h*4 bytes. Returns 9 numbers per shape: x, y (0..1, y up), angle, r1, r2 (picture heights), strength, r, g, b.
pub fn rebuild(rgba: &[u8], w: usize, h: usize, count: usize, steps: usize) -> Vec<f32> {
    let n = w * h;
    let t: Vec<[f32; 3]> = rgba.chunks_exact(4).map(|p| [p[0] as f32 / 255., p[1] as f32 / 255., p[2] as f32 / 255.]).collect();
    let lum: Vec<f32> = t.iter().map(|c| c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11).collect();
    let mut gx = vec![0f32; n];
    let mut gy = vec![0f32; n];
    for y in 1..h - 1 {
        for x in 1..w - 1 {
            let i = y * w + x;
            gx[i] = (lum[i + 1] - lum[i - 1]) / 2.;
            gy[i] = (lum[i + w] - lum[i - w]) / 2.;
        }
    }
    let map = |f: &dyn Fn(usize) -> f32| -> Vec<f32> { (0..n).map(f).collect() };
    let xx = blur(&map(&|i| gx[i] * gx[i]), w, h, 1);
    let yy = blur(&map(&|i| gy[i] * gy[i]), w, h, 1);
    let xy = blur(&map(&|i| gx[i] * gy[i]), w, h, 1);
    // Detailed places get more and smaller shapes.
    let detail = blur(&map(&|i| gx[i].hypot(gy[i])), w, h, 1);
    let mean = detail.iter().sum::<f32>() / n as f32 + 1e-5;
    let density: Vec<f32> = detail.iter().map(|d| 0.3 * mean + d.min(8. * mean)).collect();

    let mut rng = Rng(0x9E37_79B9_7F4A_7C15);
    let mut pick = |weights: &[f32], count: usize| -> Vec<usize> {
        // Evenly spread picks along the running total: no clumps, no empty areas.
        let step = weights.iter().sum::<f32>() / count as f32;
        let (mut next, mut sum, mut out) = (rng.next() * step, 0., Vec::with_capacity(count));
        for (i, v) in weights.iter().enumerate() {
            sum += v;
            while sum > next && out.len() < count {
                out.push(i);
                next += step * (0.5 + rng.next());
            }
        }
        out
    };
    let place = |i: usize, r: f32| -> Shape {
        let (d, o) = (xx[i] - yy[i], 2. * xy[i]);
        let coherent = d.hypot(o) / (xx[i] + yy[i] + 1e-7);
        let angle = o.atan2(d) / 2. + std::f32::consts::FRAC_PI_2; // along the edge
        [(i % w) as f32, (i / w) as f32, angle, (r * (1. + 1.4 * coherent)).ln(), (r / (1. + 0.9 * coherent)).ln(), 0., t[i][0], t[i][1], t[i][2]]
    };

    let mut shapes: Vec<Shape> = Vec::with_capacity(count + 60);
    let (bx, by) = (9, 5);
    let soft: Vec<Vec<f32>> = (0..3).map(|c| blur(&map(&|i| t[i][c]), w, h, h / 12)).collect();
    for j in 0..by {
        for i in 0..bx {
            let (x, y) = (i as f32 / (bx - 1) as f32 * (w - 1) as f32, j as f32 / (by - 1) as f32 * (h - 1) as f32);
            let at = y as usize * w + x as usize;
            let c = [soft[0][at], soft[1][at], soft[2][at]];
            let r = (w as f32 / bx as f32).max(h as f32 / by as f32) * 2.2;
            shapes.push([x, y, 0., r.ln(), r.ln(), BASE.ln(), c[0], c[1], c[2]]);
        }
    }
    let base = shapes.len(); // these stay as they are: blurred colors that show only in gaps
    let first = count / 2;
    let total: f32 = density.iter().sum();
    for i in pick(&density, first) {
        let spacing = (total / (density[i] * first as f32)).sqrt();
        shapes.push(place(i, (2.3 * spacing).clamp(1.5, h as f32 * 0.3)));
    }

    let threads = thread::available_parallelism().map_or(4, |n| n.get()).clamp(1, 10);
    let mut m = vec![[0f32; N]; shapes.len()];
    let mut v = vec![[0f32; N]; shapes.len()];
    let mut age = vec![0i32; shapes.len()];
    let mut acc = vec![[0f32; 4]; n];
    let band = h.div_ceil(threads);
    let grow = [steps * 15 / 100, steps * 30 / 100, steps * 45 / 100];
    for step in 0..steps {
        // Draw, then turn the sums into per-pixel error terms.
        thread::scope(|s| {
            for (k, (out, t)) in acc.chunks_mut(band * w).zip(t.chunks(band * w)).enumerate() {
                let shapes = &shapes;
                s.spawn(move || {
                    draw(shapes, w, k * band, k * band + out.len() / w, out);
                    for (o, t) in out.iter_mut().zip(t) {
                        let i = 1. / o[3];
                        let c = [o[0] * i, o[1] * i, o[2] * i];
                        let e = [c[0] - t[0], c[1] - t[1], c[2] - t[2]];
                        *o = [e[0] * i, e[1] * i, e[2] * i, (e[0] * c[0] + e[1] * c[1] + e[2] * c[2]) * i];
                    }
                });
            }
        });
        if grow.contains(&step) {
            // Add shapes where the result is still wrong.
            let mut sums = vec![[0f32; 4]; n];
            draw(&shapes, w, 0, h, &mut sums);
            let error: Vec<f32> = sums.iter().zip(&t).map(|(o, t)| (0..3).map(|c| (o[c] / o[3] - t[c]).abs()).sum::<f32>()).collect();
            let r = (1.5 * (n as f32 / count as f32).sqrt()).max(1.5);
            for i in pick(&blur(&error, w, h, 1), (count - first) / grow.len()) {
                shapes.push(place(i, r));
            }
            m.resize(shapes.len(), [0.; N]);
            v.resize(shapes.len(), [0.; N]);
            age.resize(shapes.len(), 0);
            continue;
        }
        let progress = step as f32 / steps as f32;
        let fade = 0.08 + 0.92 * (0.5 + 0.5 * (progress * std::f32::consts::PI).cos());
        let part = shapes.len().div_ceil(threads * 4);
        let jobs: Vec<_> = shapes.chunks_mut(part).zip(m.chunks_mut(part)).zip(v.chunks_mut(part).zip(age.chunks_mut(part))).enumerate().collect();
        let queue = std::sync::Mutex::new(jobs);
        thread::scope(|s| {
            for _ in 0..threads {
                s.spawn(|| loop {
                    let Some((k, ((ps, ms), (vs, ages)))) = queue.lock().unwrap().pop() else { break };
                    for j in 0..ps.len() {
                        let p = &mut ps[j];
                        if k * part + j < base { continue; }
                        let g = gradient(p, w, h, &acc);
                        ages[j] += 1;
                        let (f1, f2) = (1. - 0.9f32.powi(ages[j]), 1. - 0.99f32.powi(ages[j]));
                        let small = p[3].min(p[4]).exp();
                        let rate = [(0.06 * small).min(0.6), (0.06 * small).min(0.6), 0.03, 0.03, 0.03, 0.04, 0.012, 0.012, 0.012];
                        for c in 0..N {
                            ms[j][c] = 0.9 * ms[j][c] + 0.1 * g[c];
                            vs[j][c] = 0.99 * vs[j][c] + 0.01 * g[c] * g[c];
                            p[c] -= rate[c] * fade * (ms[j][c] / f1) / ((vs[j][c] / f2).sqrt() + 1e-9);
                        }
                        let big = (h as f32 * 0.4).ln();
                        p[3] = p[3].clamp(-0.1, big);
                        p[4] = p[4].clamp(-0.1, big);
                        p[5] = p[5].clamp(-4., 3.);
                        for c in &mut p[6..] { *c = c.clamp(0., 1.); }
                    }
                });
            }
        });
    }
    let (fw, fh) = (w as f32, h as f32);
    shapes.iter().flat_map(|p| [(p[0] + 0.5) / fw, 1. - (p[1] + 0.5) / fh, -p[2], p[3].exp() / fh, p[4].exp() / fh, p[5].exp(), p[6], p[7], p[8]]).collect()
}

/// Draws the result of `rebuild` at any size; used to check the quality.
#[allow(dead_code)]
pub fn paint(data: &[f32], w: usize, h: usize) -> Vec<[f32; 3]> {
    let (fw, fh) = (w as f32, h as f32);
    let shapes: Vec<Shape> = data.chunks_exact(N).map(|p| [p[0] * fw - 0.5, (1. - p[1]) * fh - 0.5, -p[2], (p[3] * fh).ln(), (p[4] * fh).ln(), p[5].ln(), p[6], p[7], p[8]]).collect();
    let mut out = vec![[0f32; 4]; w * h];
    draw(&shapes, w, 0, h, &mut out);
    out.iter().map(|o| [o[0] / o[3], o[1] / o[3], o[2] / o[3]]).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rebuilt_picture_matches() {
        let (w, h) = (160, 90);
        let px: Vec<u8> = (0..w * h).flat_map(|i| {
            let (x, y) = ((i % w) as f32, (i / w) as f32);
            let disc = if (x - 60.).hypot(y - 45.) < 22. { 200. } else { 20. };
            [disc as u8, (x * 1.4) as u8, (y * 2.) as u8, 255]
        }).collect();
        let out = paint(&rebuild(&px, w, h, 700, 200), w, h);
        let mse = out.iter().zip(px.chunks_exact(4)).map(|(o, p)| (0..3).map(|c| (o[c] - p[c] as f32 / 255.).powi(2)).sum::<f32>() / 3.).sum::<f32>() / (w * h) as f32;
        let psnr = -10. * mse.log10();
        assert!(psnr > 30., "PSNR {psnr}");
    }
}
