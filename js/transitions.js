/* Local, cancellable camera transitions. No external libraries or resources. */
(function () {
'use strict';
const CANCELLED = Symbol('transition-cancelled');
const WORLD_PROPERTIES = ['transform', 'transformOrigin', 'filter', 'opacity', 'willChange', 'transition'];
const VEIL_PROPERTIES = ['opacity', 'visibility', 'pointerEvents', 'willChange', 'transition'];

function create({world, veil} = {}) {
  if (!world || !world.style || !veil || !veil.style) {
    throw new TypeError('La transición necesita el escenario y su velo.');
  }
  let current = null;
  let sequence = 0;
  veil.classList.add('n4-transition-veil');
  veil.setAttribute('aria-hidden', 'true');
  hideVeil();

  function snapshot(element, properties) {
    const saved = {};
    for (const property of properties) saved[property] = element.style[property] || '';
    return saved;
  }
  function restore(element, saved) {
    for (const [property, value] of Object.entries(saved)) element.style[property] = value;
  }
  function active(run) { return current === run && !run.cancelled; }
  function hideVeil() {
    veil.style.opacity = '0';
    veil.style.visibility = 'hidden';
    veil.style.pointerEvents = 'none';
    veil.classList.remove('n4-transition-visible');
  }
  function clearAnimations(run) {
    for (const animation of run.animations) {
      try { animation.cancel(); } catch {}
    }
    run.animations.clear();
  }
  function clearWaits(run) {
    for (const pending of run.waits) {
      clearTimeout(pending.id);
      pending.resolve(false);
    }
    run.waits.clear();
  }
  function clean(run) {
    clearAnimations(run);
    clearWaits(run);
  }
  function resetVisuals(run) {
    restore(world, run.worldStyles);
    restore(veil, run.veilStyles);
    world.classList.remove('n4-transitioning');
    world.removeAttribute('data-transition');
    hideVeil();
  }
  function wait(run, duration) {
    if (!active(run)) return Promise.resolve(false);
    return new Promise(resolve => {
      const pending = {id: 0, resolve};
      pending.id = setTimeout(() => {
        run.waits.delete(pending);
        resolve(active(run));
      }, duration);
      run.waits.add(pending);
    });
  }
  function animate(run, element, from, to, duration, easing, delay = 0) {
    if (!active(run)) return;
    if (typeof element.animate === 'function') {
      try {
        const animation = element.animate([from, to], {duration, delay, easing, fill: 'both'});
        run.animations.add(animation);
        // Cancellation rejects finished in browsers; it is an expected outcome.
        if (animation.finished && typeof animation.finished.catch === 'function') animation.finished.catch(() => {});
        return;
      } catch {}
    }
    // Timed CSS fallback uses the same phase deadlines as Web Animations.
    element.style.transition = 'none';
    for (const [property, value] of Object.entries(from)) element.style[property] = value;
    if (typeof element.getBoundingClientRect === 'function') element.getBoundingClientRect();
    element.style.transition = Object.keys(to).map(property => {
      const cssProperty = property.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
      return `${cssProperty} ${duration}ms ${easing} ${delay}ms`;
    }).join(', ');
    for (const [property, value] of Object.entries(to)) element.style[property] = value;
  }
  function reducedMotion(motion) {
    if (motion === false) return true;
    try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch { return false; }
  }
  function originValue(origin) {
    if (!Array.isArray(origin) || origin.length < 2) return '50% 50%';
    return origin.slice(0, 2).map(value => {
      const number = Number(value);
      return (Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 50) + '%';
    }).join(' ');
  }

  function go(commit, {origin = [50, 50], outward = false, motion = true} = {}) {
    if (current) return current.promise;
    if (typeof commit !== 'function') return Promise.reject(new TypeError('Falta el cambio de escenario.'));
    let signalCancel;
    const run = {
      id: ++sequence,
      cancelled: false,
      animations: new Set(),
      waits: new Set(),
      worldStyles: snapshot(world, WORLD_PROPERTIES),
      veilStyles: snapshot(veil, VEIL_PROPERTIES),
      cancelSignal: new Promise(resolve => { signalCancel = resolve; }),
      signalCancel: value => signalCancel(value),
      promise: null
    };
    current = run;
    run.promise = (async () => {
      const reduced = reducedMotion(motion);
      const approach = reduced ? 0 : 150;
      const uncover = reduced ? 0 : 180;
      const easing = 'cubic-bezier(.22,.7,.25,1)';
      try {
        world.classList.add('n4-transitioning');
        world.setAttribute('data-transition', outward ? 'leaving' : 'entering');
        world.style.transformOrigin = originValue(origin);
        world.style.willChange = reduced ? 'opacity' : 'transform, opacity';
        veil.style.willChange = 'opacity';
        veil.style.visibility = 'visible';
        veil.style.pointerEvents = 'auto';
        veil.classList.add('n4-transition-visible');
        veil.setAttribute('data-tone', outward ? 'night' : 'warm');

        if (!reduced) {
          animate(run, world,
            {transform: 'scale(1)', opacity: '1'},
            {transform: `scale(${outward ? '.985' : '1.08'})`, opacity: '.96'},
            approach, easing);
        }
        animate(run, veil, {opacity: '0'}, {opacity: '1'}, approach, 'ease-in-out');
        if (!await wait(run, approach)) return false;

        // Install a solid veil before cancelling the previous animation fills.
        veil.style.opacity = '1';
        clearAnimations(run);
        world.style.transition = 'none';
        veil.style.transition = 'none';
        world.style.opacity = reduced ? '1' : '.99';
        world.style.transformOrigin = '50% 50%';
        world.style.transform = reduced ? 'none' : 'scale(1.025)';

        // The microtask check prevents commit from starting after cancellation.
        const committed = await Promise.race([
          Promise.resolve().then(() => active(run) ? commit() : CANCELLED),
          run.cancelSignal
        ]);
        if (committed === CANCELLED || !active(run)) return false;

        if (!reduced) {
          animate(run, world,
            {transform: 'scale(1.025)', opacity: '.99'},
            {transform: 'scale(1)', opacity: '1'},
            uncover, easing);
        }
        animate(run, veil, {opacity: '1'}, {opacity: '0'}, uncover, 'ease-out');
        if (!await wait(run, uncover)) return false;
        return true;
      } finally {
        clean(run);
        if (current === run) {
          resetVisuals(run);
          current = null;
        }
      }
    })();
    return run.promise;
  }

  function cancel() {
    const run = current;
    if (!run) { hideVeil(); return; }
    run.cancelled = true;
    run.signalCancel(CANCELLED);
    clean(run);
    resetVisuals(run);
    current = null;
  }

  return Object.freeze({go, get busy() { return current !== null; }, cancel});
}
window.Navidad4Transition = Object.freeze({create});
})();
