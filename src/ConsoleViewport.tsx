import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type Props = { active: boolean; tools: ReactNode; children: ReactNode; onResize: () => void };
export function ConsoleViewport({ active, tools, children, onResize }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const resizeRef = useRef(onResize); resizeRef.current = onResize;
  const [zoom, setZoom] = useState(() => navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches ? innerWidth < 900 ? 1.75 : 1.5 : 1);
  const [size, setSize] = useState({ width: 1000, height: 1000 / 1.66, viewportWidth: 1000, viewportHeight: 650 });
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!active || !element) return;
    const measure = () => {
      const width = element.clientWidth, height = element.clientHeight;
      if (!width || !height) return;
      const consoleWidth = Math.min(width, height * 1.66);
      setSize(current => current.viewportWidth === width && current.viewportHeight === height ? current : { width: consoleWidth, height: consoleWidth / 1.66, viewportWidth: width, viewportHeight: height });
    };
    const observer = new ResizeObserver(measure); observer.observe(element); measure();
    return () => observer.disconnect();
  }, [active]);
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!active || !element) return;
    resizeRef.current();
    if (zoom === 1) { element.scrollTo(0, 0); return; }
    // Put the working faders in view first; the rest of the console remains scrollable.
    const bank = element.querySelector('.fixture-section')?.getBoundingClientRect();
    if (!bank) return;
    const frame = element.getBoundingClientRect();
    element.scrollTo({ left: Math.max(0, element.scrollLeft + bank.left - frame.left + bank.width / 2 - element.clientWidth / 2), top: Math.max(0, element.scrollTop + bank.top - frame.top + bank.height / 2 - element.clientHeight / 2) });
  }, [active, size.width, size.height, zoom]);
  if (!active) return <>{tools}{children}</>;
  const changeZoom = (next: number) => { resizeRef.current(); setZoom(next); };
  const width = size.width * zoom, height = size.height * zoom;
  return <>
    <div className="controller-tools"><div className="zoom-controls" aria-label="콘솔 크기"><button aria-label="콘솔 축소" disabled={zoom <= 1} onClick={() => changeZoom(Math.max(1, zoom - .25))}>−</button><output data-testid="console-zoom">{Math.round(zoom * 100)}%</output><button aria-label="콘솔 확대" disabled={zoom >= 2} onClick={() => changeZoom(Math.min(2, zoom + .25))}>+</button><button onClick={() => changeZoom(1)}>전체보기</button></div>{tools}</div>
    <div className="console-viewport" ref={viewport} aria-label="콘솔 스크롤 영역" tabIndex={0}>
      <div className="console-scale-surface" style={{ width: Math.max(size.viewportWidth, width), height: Math.max(size.viewportHeight, height) }}>
        <div className="console-scale-content" style={{ width: size.width, height: size.height, left: Math.max(0, (size.viewportWidth - width) / 2), top: Math.max(0, (size.viewportHeight - height) / 2), transform: `scale(${zoom})` }}>{children}</div>
      </div>
    </div>
  </>;
}
