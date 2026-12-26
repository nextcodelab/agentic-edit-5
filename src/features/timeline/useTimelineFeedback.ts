import { useLayoutEffect, type RefObject } from 'react';
import './timelineFeedback.css';

type Mark = { left: number; top: number; width: number; height: number; label: string; timing: string; selected: boolean };
const itemSelector = '[data-timeline-item]';

// Measure the actual lane positions so ripple cuts, reordering and external
// commands all share a single coordinate system, independent of scroll.
function measure(track: HTMLElement) {
  const origin = track.getBoundingClientRect();
  const marks = new Map<string, Mark>();
  for (const el of track.querySelectorAll<HTMLElement>(itemSelector)) {
    const { left, top, width, height } = el.getBoundingClientRect();
    marks.set(el.dataset.timelineItem!, {
      left: left - origin.left, top: top - origin.top, width, height,
      label: el.getAttribute('aria-label') ?? '', timing: el.dataset.cut ?? '',
      selected: el.matches('.selected,[aria-selected="true"],[aria-pressed="true"]'),
    });
  }
  return marks;
}

function changed(record: MutationRecord) {
  if (record.type === 'attributes') return (record.target as Element).matches(itemSelector);
  return [...record.addedNodes, ...record.removedNodes].some(node =>
    node instanceof Element && (node.matches(itemSelector) || node.querySelector(itemSelector)));
}

export function useTimelineFeedback(ruler: RefObject<HTMLDivElement | null>, scale: number) {
  useLayoutEffect(() => {
    const track = ruler.current?.closest<HTMLElement>('.track');
    const viewport = track?.closest<HTMLElement>('.track-scroll');
    if (!track || !viewport) return;
    let last = measure(track);
    let dragging = false;
    const cues = new Map<string, HTMLElement>();
    const clear = () => { for (const cue of cues.values()) cue.remove(); cues.clear(); };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new MutationObserver(records => {
      if (!records.some(changed)) return;
      if (track.querySelector('[data-adjusting]')) { dragging = true; return; }
      const current = measure(track);
      const previous = last;
      last = current;
      const settled = dragging;
      dragging = false;
      if (document.hidden) return;
      const x = viewport.scrollLeft, y = viewport.scrollTop;
      const right = x + viewport.clientWidth, bottom = y + viewport.clientHeight;
      let count = 0;
      for (const [id, to] of current) {
        const from = previous.get(id);
        if (to.left >= right || to.top >= bottom || to.left + to.width <= x || to.top + to.height <= y) continue;
        const resize = from && (from.width !== to.width || from.timing !== to.timing);
        const move = from && (from.left !== to.left || from.top !== to.top);
        const focus = to.selected && !from?.selected;
        if (from && !move && !resize && !focus && from.label === to.label) continue;
        const cue = document.createElement('div');
        cue.className = 'cut-cue';
        cue.setAttribute('aria-hidden', 'true');
        cue.dataset.kind = !from ? 'add' : resize ? 'trim' : move ? 'move' : 'target';
        // Clip the cue to the visible area. It never grows the scroll surface
        // or moves an interactive handle away from the underlying edit.
        const left = Math.max(x, to.left);
        const width = Math.min(right, to.left + to.width) - left;
        Object.assign(cue.style, { left: left + 'px', width: width + 'px', top: to.top + 'px', height: to.height + 'px' });
        const delta = from && Math.round(((resize ? to.width - from.width : to.left - from.left)) / scale);
        if (width > 44) cue.textContent = !from ? '+' : delta ? (delta > 0 ? '+' : '−') + Math.abs(delta) + ' f' : '';
        cues.get(id)?.remove();
        cues.set(id, cue);
        track.append(cue);
        const simple = settled || reduced.matches || (!move && !resize && from);
        const origin = from
          ? `translate(${Math.max(x, Math.min(right, from.left)) - left}px,${from.top - to.top}px) scaleX(${Math.max(1, Math.min(right, from.left + from.width) - Math.max(x, from.left)) / Math.max(1, width)})`
          : 'scale(.78,.7)';
        const frames: Keyframe[] = simple ? [{ opacity: 1 }] : [
          { transform: origin, opacity: .6, easing: 'cubic-bezier(.18,.72,.26,1)' },
          { transform: 'none', opacity: 1, offset: .5 },
        ];
        frames.push({ opacity: 1, offset: .67 }, { opacity: 0 });
        const animation = cue.animate(frames, { duration: simple ? 380 : 760 });
        animation.oncancel = animation.onfinish = () => {
          cue.remove();
          if (cues.get(id) === cue) cues.delete(id);
        };
        if (++count >= 12) break;
      }
    });
    observer.observe(track, { subtree: true, childList: true,
      attributeFilter: ['data-adjusting', 'data-cut', 'aria-label', 'aria-selected', 'aria-pressed', 'class', 'style'] });
    track.addEventListener('pointerdown', clear, true);
    return () => { observer.disconnect(); track.removeEventListener('pointerdown', clear, true); clear(); };
  }, [ruler, scale]);
}
