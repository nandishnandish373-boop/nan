import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Smartphone, Watch } from 'lucide-react';

export interface ConnectPortal3DProps {
  bleConnected: boolean;
  bleScanning: boolean;
  bleDeviceName: string | null;
  liveBpm: number | null;
  batteryPct: number | null;
  phoneLinked: boolean;
  phoneName: string | null;
}

function drawPhoneScreen(canvas: HTMLCanvasElement, linked: boolean, phoneName: string | null) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#071412');
  grad.addColorStop(1, '#040809');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Top notch
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 42, 14, 84, 16, 8);
  ctx.fill();

  // Brand header
  ctx.fillStyle = linked ? '#34d399' : '#64748b';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ONE PIECE', w / 2, 74);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('ANDROID COMPANION', w / 2, 96);

  // Wi-Fi concentric arcs
  const cx = w / 2;
  const cy = 200;
  for (let i = 1; i <= 3; i++) {
    ctx.strokeStyle = linked ? `rgba(52, 211, 153, ${0.95 - i * 0.22})` : 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy + 28, i * 24, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.fillStyle = linked ? '#10b981' : '#475569';
  ctx.beginPath();
  ctx.arc(cx, cy + 28, 7, 0, Math.PI * 2);
  ctx.fill();

  // Status block
  ctx.fillStyle = linked ? '#ffffff' : '#94a3b8';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(linked ? 'LINKED' : 'STANDBY', w / 2, 295);

  ctx.fillStyle = linked ? '#6ee7b7' : '#64748b';
  ctx.font = '14px sans-serif';
  ctx.fillText((phoneName || 'Scan QR to pair').slice(0, 22), w / 2, 326);

  // Bottom indicator card
  ctx.strokeStyle = linked ? 'rgba(16, 185, 129, 0.65)' : 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(26, 368, w - 52, 82, 14);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('HEALTH CONNECT BRIDGE', w / 2, 398);
  ctx.fillStyle = linked ? '#34d399' : '#64748b';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(linked ? 'READY TO SYNC' : 'AWAITING PAIR', w / 2, 428);
}

function drawWatchScreen(
  canvas: HTMLCanvasElement,
  connected: boolean,
  scanning: boolean,
  bpm: number | null,
  battery: number | null
) {
  const ctx = canvas.getContext('2d')!;
  const s = canvas.width;
  const c = s / 2;

  ctx.fillStyle = '#040909';
  ctx.fillRect(0, 0, s, s);

  // Outer dial ring
  ctx.strokeStyle = connected ? '#10b981' : scanning ? '#2dd4bf' : '#334155';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(c, c, c - 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = connected ? '#34d399' : '#64748b';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(connected ? 'BLE LIVE' : scanning ? 'SCANNING' : 'BLE IDLE', c, 94);

  // Center numeric readout (STRICTLY real BPM or '--')
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 68px monospace';
  ctx.fillText(bpm !== null ? String(bpm) : '--', c, 168);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px sans-serif';
  ctx.fillText('BPM', c, 198);

  ctx.fillStyle = battery !== null ? '#6ee7b7' : '#64748b';
  ctx.font = '18px monospace';
  ctx.fillText(battery !== null ? `BAT ${battery}%` : 'BAT --', c, 238);
}

export function ConnectPortal3D({
  bleConnected,
  bleScanning,
  bleDeviceName,
  liveBpm,
  batteryPct,
  phoneLinked,
  phoneName,
}: ConnectPortal3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef({
    bleConnected,
    bleScanning,
    liveBpm,
    batteryPct,
    phoneLinked,
    phoneName,
  });
  stateRef.current = { bleConnected, bleScanning, liveBpm, batteryPct, phoneLinked, phoneName };

  const texUpdateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (texUpdateRef.current) texUpdateRef.current();
  }, [bleConnected, bleScanning, liveBpm, batteryPct, phoneLinked, phoneName]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!testGl) {
        setWebglError('WebGL is unavailable on this browser.');
        return;
      }
      const debugExt = testGl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = debugExt ? String(testGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|Software|Basic Render|WARP/i.test(rendererStr);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x040708);
      scene.fog = new THREE.FogExp2(0x040708, 0.085);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      envScene.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        40
      );
      camera.position.set(0, 0.72, 5.4);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 3.2;
      controls.maxDistance = 8.2;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.minPolarAngle = Math.PI * 0.25;

      // Studio lighting
      scene.add(new THREE.HemisphereLight(0xd1fae5, 0x0b1214, 1.0));
      const key = new THREE.DirectionalLight(0xe6fff5, 2.2);
      key.position.set(3.2, 4.2, 3.8);
      scene.add(key);
      const rimL = new THREE.DirectionalLight(0x10b981, 2.0);
      rimL.position.set(-4, 1.5, -2.5);
      scene.add(rimL);
      const rimR = new THREE.DirectionalLight(0x2dd4bf, 1.5);
      rimR.position.set(4, 1.5, -2.5);
      scene.add(rimR);

      const geos: THREE.BufferGeometry[] = [];
      const mats: THREE.Material[] = [];
      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        geos.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        mats.push(m);
        return m;
      };

      const chassisMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x161c20, roughness: 0.28, metalness: 0.88 })
      );
      const titaniumMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.26, metalness: 0.92 })
      );
      const strapMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0f1618, roughness: 0.84, metalness: 0.06 })
      );
      const emeraldGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 1.15,
          roughness: 0.25,
          metalness: 0.35,
        })
      );
      const tealRingMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x0d9488,
          emissiveIntensity: 0.85,
          roughness: 0.3,
          metalness: 0.3,
          transparent: true,
          opacity: 0.85,
        })
      );

      // === 1. FLOATING 3D ANDROID SMARTPHONE (LEFT) ===
      const phoneCanvas = document.createElement('canvas');
      phoneCanvas.width = 256;
      phoneCanvas.height = 512;
      drawPhoneScreen(phoneCanvas, stateRef.current.phoneLinked, stateRef.current.phoneName);
      const phoneTex = new THREE.CanvasTexture(phoneCanvas);
      phoneTex.colorSpace = THREE.SRGBColorSpace;
      const phoneScreenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: phoneTex,
          emissiveMap: phoneTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.72,
          roughness: 0.14,
          metalness: 0.1,
        })
      );

      const phoneGroup = new THREE.Group();
      phoneGroup.position.set(-1.92, 0.06, 0.15);
      phoneGroup.rotation.set(-0.08, 0.34, 0.04);

      const pBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.88, 0.095)), chassisMat);
      phoneGroup.add(pBody);
      const pFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 1.9, 0.045)), titaniumMat);
      phoneGroup.add(pFrame);
      const pEdgeAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.82, 0.012)), emeraldGlowMat);
      pEdgeAccent.position.z = 0.042;
      phoneGroup.add(pEdgeAccent);
      const pScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 1.76)), phoneScreenMat);
      pScreen.position.z = 0.052;
      phoneGroup.add(pScreen);
      scene.add(phoneGroup);

      // === 2. FLOATING 3D SMARTWATCH (RIGHT) ===
      const watchCanvas = document.createElement('canvas');
      watchCanvas.width = 280;
      watchCanvas.height = 280;
      drawWatchScreen(
        watchCanvas,
        stateRef.current.bleConnected,
        stateRef.current.bleScanning,
        stateRef.current.liveBpm,
        stateRef.current.batteryPct
      );
      const watchTex = new THREE.CanvasTexture(watchCanvas);
      watchTex.colorSpace = THREE.SRGBColorSpace;
      const watchScreenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: watchTex,
          emissiveMap: watchTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.85,
          roughness: 0.14,
          metalness: 0.1,
        })
      );

      const watchGroup = new THREE.Group();
      watchGroup.position.set(1.92, 0.08, 0.18);
      watchGroup.rotation.set(-0.08, -0.36, -0.05);

      const wBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.19, 36)), chassisMat);
      wBody.rotation.x = Math.PI / 2;
      watchGroup.add(wBody);
      const wBezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.52, 0.036, 16, 40)), titaniumMat);
      wBezel.position.z = 0.095;
      watchGroup.add(wBezel);
      const wGlow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.57, 0.014, 12, 40)), emeraldGlowMat);
      wGlow.position.z = 0.02;
      watchGroup.add(wGlow);
      const wScreen = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.49, 36)), watchScreenMat);
      wScreen.position.z = 0.1;
      watchGroup.add(wScreen);
      // Watch crown
      const wCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 14)), emeraldGlowMat);
      wCrown.rotation.z = Math.PI / 2;
      wCrown.position.set(0.59, 0.08, 0);
      watchGroup.add(wCrown);
      // Top & bottom sport straps
      for (const dir of [-1, 1]) {
        const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.62, 0.075)), strapMat);
        strap.position.set(0, dir * 0.72, -0.14);
        strap.rotation.x = dir * 0.42;
        watchGroup.add(strap);
      }
      scene.add(watchGroup);

      // === 3. CENTRAL HOLOGRAPHIC CONNECTION PORTAL ===
      const portalGroup = new THREE.Group();
      const ringOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.018, 12, 64)), emeraldGlowMat);
      portalGroup.add(ringOuter);
      const ringMid = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.014, 12, 48)), tealRingMat);
      ringMid.rotation.x = 0.4;
      portalGroup.add(ringMid);
      const ringInner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.022, 12, 42)), emeraldGlowMat);
      ringInner.rotation.y = 0.65;
      portalGroup.add(ringInner);
      // Wi-Fi concentric floating arcs above portal
      const wifiGroup = new THREE.Group();
      wifiGroup.position.set(0, 1.15, 0);
      for (let i = 1; i <= 3; i++) {
        const arc = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(i * 0.16, 0.012, 8, 24, Math.PI * 0.65)),
          tealRingMat
        );
        arc.rotation.z = Math.PI * 0.175;
        wifiGroup.add(arc);
      }
      portalGroup.add(wifiGroup);

      // Subtle core diamond node
      const coreMesh = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x34d399,
            emissive: 0x10b981,
            emissiveIntensity: 1.4,
            wireframe: true,
          })
        )
      );
      portalGroup.add(coreMesh);
      scene.add(portalGroup);

      // === 4. ANIMATED DATA LINK ARCS & GLOWING BEADS ===
      const leftCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-1.42, 0.18, 0.12),
        new THREE.Vector3(-0.7, 0.72, 0.35),
        new THREE.Vector3(0, 0.08, 0)
      );
      const rightCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.08, 0),
        new THREE.Vector3(0.7, 0.72, 0.35),
        new THREE.Vector3(1.42, 0.18, 0.12)
      );
      const arcMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.48 })
      );
      scene.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(leftCurve, 32, 0.012, 8, false)), arcMat));
      scene.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rightCurve, 32, 0.012, 8, false)), arcMat));

      const beadGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 12));
      const beadMatL = trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      const beadMatR = trackMat(new THREE.MeshBasicMaterial({ color: 0x2dd4bf }));
      const beadL = new THREE.Mesh(beadGeo, beadMatL);
      const beadR = new THREE.Mesh(beadGeo, beadMatR);
      scene.add(beadL, beadR);

      // === 5. GLOWING EMERALD PARTICLE FIELD ===
      const pCount = 160;
      const pPositions = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPositions[i * 3] = (Math.random() - 0.5) * 9.5;
        pPositions[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
        pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5.2 - 1.2;
      }
      const pGeo = trackGeo(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      const pMat = trackMat(
        new THREE.PointsMaterial({ color: 0x34d399, size: 0.045, transparent: true, opacity: 0.65 })
      );
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);

      // Subtle dark studio grid ring beneath devices
      const floorRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.1, 2.9, 64)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.08,
            side: THREE.DoubleSide,
          })
        )
      );
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.y = -1.25;
      scene.add(floorRing);

      // Texture refresher triggered only when React props change
      texUpdateRef.current = () => {
        const st = stateRef.current;
        drawPhoneScreen(phoneCanvas, st.phoneLinked, st.phoneName);
        phoneTex.needsUpdate = true;
        drawWatchScreen(watchCanvas, st.bleConnected, st.bleScanning, st.liveBpm, st.batteryPct);
        watchTex.needsUpdate = true;
      };

      const ro = new ResizeObserver(() => {
        if (!container || !renderer) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      const gl = renderer.getContext();
      let disposed = false;
      let rafId = 0;
      let timeoutId = 0;
      const start = performance.now();

      const afterDraw = (cb: FrameRequestCallback) => {
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(cb);
          return;
        }
        const gl2 = gl as WebGL2RenderingContext;
        if (typeof gl2.fenceSync === 'function') {
          const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl2.flush();
          let settled = false;
          const poll = () => {
            if (disposed || settled) return;
            const status = sync ? gl2.clientWaitSync(sync, 0, 0) : gl2.ALREADY_SIGNALED;
            if (status === gl2.ALREADY_SIGNALED || status === gl2.CONDITION_SATISFIED) {
              settled = true;
              if (sync) gl2.deleteSync(sync);
              rafId = requestAnimationFrame(cb);
            } else {
              timeoutId = window.setTimeout(poll, 16);
            }
          };
          timeoutId = window.setTimeout(() => {
            if (disposed || settled) return;
            settled = true;
            if (sync) gl2.deleteSync(sync);
            rafId = requestAnimationFrame(cb);
          }, 80);
          poll();
        } else {
          timeoutId = window.setTimeout(() => {
            if (!disposed) rafId = requestAnimationFrame(cb);
          }, 80);
        }
      };

      const tick = (now: number) => {
        if (disposed || !renderer) return;
        const t = (now - start) / 1000;
        const st = stateRef.current;

        phoneGroup.position.y = 0.06 + Math.sin(t * 1.15) * 0.08;
        watchGroup.position.y = 0.08 + Math.sin(t * 1.15 + 1.4) * 0.08;

        const spinBoost = st.bleConnected || st.phoneLinked ? 1.55 : st.bleScanning ? 2.4 : 0.7;
        ringOuter.rotation.z = t * 0.25 * spinBoost;
        ringMid.rotation.y = -t * 0.45 * spinBoost;
        ringInner.rotation.x = t * 0.6 * spinBoost;
        coreMesh.rotation.y = t * 0.9 * spinBoost;
        coreMesh.rotation.x = t * 0.4;
        wifiGroup.position.y = 1.1 + Math.sin(t * 1.8) * 0.05;
        particles.rotation.y = t * 0.04;

        // Data packet beads move actively when connected or scanning
        const speedL = st.phoneLinked ? 0.55 : 0.16;
        const speedR = st.bleConnected ? 0.65 : st.bleScanning ? 1.1 : 0.16;
        leftCurve.getPointAt((t * speedL) % 1, beadL.position);
        rightCurve.getPointAt((t * speedR) % 1, beadR.position);
        beadL.visible = st.phoneLinked;
        beadR.visible = st.bleConnected || st.bleScanning;
        arcMat.opacity = st.bleConnected || st.phoneLinked ? 0.8 : 0.28;

        controls.update();
        renderer.render(scene, camera);
        afterDraw(tick);
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        ro.disconnect();
        controls.dispose();
        phoneTex.dispose();
        watchTex.dispose();
        for (const g of geos) g.dispose();
        for (const m of mats) m.dispose();
        envRT.dispose();
        renderer?.dispose();
        texUpdateRef.current = null;
      };
    } catch (err) {
      renderer?.dispose();
      setWebglError(err instanceof Error ? err.message : 'Unable to start 3D Connect Portal.');
    }
  }, []);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-emerald-500/25 bg-[#040708] aspect-[21/9] min-h-[260px] sm:min-h-[340px]">
      {webglError ? (
        <div className="absolute inset-0 flex flex-col sm:flex-row items-center justify-center gap-6 p-6 text-center">
          <div className="space-y-1">
            <Smartphone className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-xs font-semibold text-white">Android Phone</p>
            <p className="text-[11px] text-zinc-400">{phoneLinked ? `Linked: ${phoneName}` : 'Not linked'}</p>
          </div>
          <div className="h-px w-16 bg-emerald-500/40" />
          <div className="space-y-1">
            <Watch className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-xs font-semibold text-white">Smartwatch BLE</p>
            <p className="text-[11px] text-zinc-400">
              {bleConnected ? `${bleDeviceName ?? 'Watch'} · ${liveBpm ?? '--'} bpm` : 'Disconnected'}
            </p>
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      )}

      {/* Clean corner badges — NO backdrop-filter over WebGL! */}
      <div
        className="pointer-events-none absolute top-3 left-3 rounded-xl px-3 py-1.5 border border-emerald-500/25 text-[11px]"
        style={{ backgroundColor: 'rgba(4, 7, 8, 0.88)' }}
      >
        <p className="font-mono uppercase tracking-wider text-emerald-300">
          {bleConnected || phoneLinked ? 'DEVICE LINK ACTIVE' : bleScanning ? 'SCANNING BLE...' : 'READY TO PAIR'}
        </p>
        <p className="text-[10px] text-zinc-400">Drag to orbit · scroll to zoom</p>
      </div>

      <div
        className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap justify-between gap-2 text-[10px] font-mono"
      >
        <div
          className="px-2.5 py-1 rounded-lg border border-emerald-500/20 text-zinc-200"
          style={{ backgroundColor: 'rgba(4, 7, 8, 0.88)' }}
        >
          PHONE: {phoneLinked ? `LINKED (${phoneName || 'Android'})` : 'DISCONNECTED'}
        </div>
        <div
          className="px-2.5 py-1 rounded-lg border border-emerald-500/20 text-zinc-200"
          style={{ backgroundColor: 'rgba(4, 7, 8, 0.88)' }}
        >
          WATCH: {bleConnected ? `${bleDeviceName || 'BLE Watch'} · ${liveBpm ?? '--'} BPM` : 'DISCONNECTED'}
        </div>
      </div>
    </div>
  );
}
