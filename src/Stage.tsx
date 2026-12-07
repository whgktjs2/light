import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { output, type LightState } from '../shared/state';
import { emitters } from '../shared/layout';

export function Stage({ state }: { state: LightState }) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef(state); current.current = state;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = host.current!;
    let renderer: T.WebGLRenderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: false }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    element.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', '앞뒤 흰색 조명과 왼쪽 중앙 오른쪽 핀조명이 비추는 강당 무대');
    const scene = new T.Scene(); scene.background = new T.Color('#121720');
    scene.fog = new T.Fog('#121720', 20, 48);
    const camera = new T.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 5.0, 19); camera.lookAt(0, 2.05, -2.1);
    scene.add(new T.HemisphereLight('#aebcd4', '#3d251e', 0.75));
    const ambient = new T.DirectionalLight('#c0d0ed', 0.7); ambient.position.set(0, 6, 8); scene.add(ambient);
    const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: .85 }));
      mesh.position.set(x, y, z); scene.add(mesh); return mesh;
    };
    // Model coordinates: world X = plan X, world Y = plan Z, world Z = -plan Y.
    box(12, .8, 5, '#554333', 0, -.4, -2.5);
    box(12, .035, 5, '#a37d55', 0, .015, -2.5);
    box(12.05, .055, .08, '#caab7b', 0, .04, 0);
    for (let x = -5.8; x < 6; x += .24) box(.008, .005, 5, '#6d543d', x, .037, -2.5);
    for (let x = -5.9; x < 6; x += .16) box(.035, .65, .025, '#70583f', x, -.43, .015);
    box(14.7, 6.5, .25, '#252b35', 0, 2.4, -5.25);
    box(.65, 5.8, 5.2, '#3e444d', -6.55, 2.1, -2.5);
    box(.65, 5.8, 5.2, '#3e444d', 6.55, 2.1, -2.5);
    box(13.8, .5, .55, '#40454d', 0, 5.25, -4.9);
    box(8.3, 3.55, .12, '#111820', 0, 2.45, -5.02);
    box(8.05, 3.3, .05, '#283546', 0, 2.45, -4.93);
    box(11.6, .55, .08, '#283241', 0, 4.63, -4.75);
    // Curtain pleats, independent of the final lighting arrangement.
    for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
      const curtain = new T.Mesh(new T.CylinderGeometry(.13, .16, 5, 10), new T.MeshStandardMaterial({ color: i % 2 ? '#141b2c' : '#202b42', roughness: 1 }));
      curtain.position.set(side * (4.35 + i * .14), 2.5, -4.65 + Math.sin(i * 2) * .08); scene.add(curtain);
    }
    const floor = new T.Mesh(new T.PlaneGeometry(45, 35), new T.MeshStandardMaterial({ color: '#171c24', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.82, 0); scene.add(floor);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) box(.9, .2 * (i + 1), .35, '#8c7051', side * 6.15, -.8 + .1 * (i + 1), -.2 - i * .35);
    // Two wash groups and six front pin fixtures, paired on channels 3, 4, 5.
    // Channels 6–20 stay unassigned; no invented fixtures behind the banner.
    const rig: { channel: number; kind: 'wash' | 'pin'; intensity: number; spot: T.SpotLight; beam: T.Mesh; lens: T.Mesh }[] = [];
    emitters.forEach(emitter => {
      const color = current.current.colors[emitter.channel];
      const source = new T.Vector3(...emitter.source);
      const target = new T.Vector3(...emitter.target);
      const spot = new T.SpotLight(color, emitter.intensity, 20, emitter.angle, .8, 1.4);
      spot.position.copy(source); spot.target.position.copy(target); scene.add(spot, spot.target);
      const housing = new T.Mesh(new T.CylinderGeometry(.17, .22, .45, 16), new T.MeshStandardMaterial({ color: '#10151d', metalness: .7, roughness: .4 }));
      housing.position.copy(source); housing.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), target.clone().sub(source).normalize()); scene.add(housing);
      const lens = new T.Mesh(new T.SphereGeometry(.13, 12, 8), new T.MeshBasicMaterial({ color })); lens.position.copy(source).lerp(target, .045); scene.add(lens);
      const length = source.distanceTo(target);
      const material = new T.MeshBasicMaterial({ color, transparent: true, opacity: .08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const beam = new T.Mesh(new T.ConeGeometry(emitter.radius, length, 32, 1, true), material);
      beam.position.copy(source).lerp(target, .5); beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), source.clone().sub(target).normalize()); scene.add(beam);
      rig.push({ channel: emitter.channel, kind: emitter.kind, intensity: emitter.intensity, spot, beam, lens });
    });
    box(11, .055, .055, '#56606e', 0, 5.45, 1.15);
    box(11, .055, .055, '#56606e', 0, 5.04, -4.5);
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height); camera.aspect = width / Math.max(height, 1);
      const tangent = Math.tan(T.MathUtils.degToRad(20));
      const distance = Math.max(4.2 / (tangent * .9), 7.1 / (tangent * camera.aspect * .85));
      camera.position.set(0, 2.3 + distance * .14, -2.3 + distance);
      camera.lookAt(0, 2.3, -2.3); camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    let frame = 0;
    const draw = () => {
      rig.forEach(({ channel, kind, intensity, spot, beam, lens }) => {
        const value = output(current.current, channel) / 100;
        const color = current.current.colors[channel];
        spot.color.set(color);
        (beam.material as T.MeshBasicMaterial).color.set(color);
        (lens.material as T.MeshBasicMaterial).color.set(color);
        spot.intensity = value * intensity;
        (beam.material as T.MeshBasicMaterial).opacity = value * (kind === 'pin' ? .095 : .008);
        lens.visible = value > 0;
      });
      renderer.render(scene, camera); frame = requestAnimationFrame(draw);
    };
    const lost = (event: Event) => { event.preventDefault(); setFailed(true); };
    renderer.domElement.addEventListener('webglcontextlost', lost);
    draw();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); renderer.domElement.removeEventListener('webglcontextlost', lost);
      scene.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); const materials = Array.isArray(o.material) ? o.material : [o.material]; materials.forEach(m => m.dispose()); } });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div className="stage-render" ref={host}>{failed && <div className="webgl-error">3D 화면을 표시할 수 없습니다. WebGL을 지원하는 브라우저에서 새로고침해 주세요.</div>}</div>;
}
