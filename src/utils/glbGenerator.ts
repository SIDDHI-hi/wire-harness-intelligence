// ===================================================================
// glbGenerator.ts — Procedural 3D Wire Harness GLB Generator
//
// Takes connector + wire data from the netlist and generates a
// production-quality .GLB file entirely in the browser using Three.js.
//
// Flow: NetlistRow[] + Connector[] → Three.js Scene → GLTFExporter → .glb Blob
// ===================================================================
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { HarnessData, NetlistRow, Connector } from '../mockData';

// ── Wire color mapping (3-letter code → hex) ──
const WIRE_COLOR_MAP: Record<string, number> = {
  RED: 0xcc2222,
  BLK: 0x222222,
  WHT: 0xcccccc,
  GRN: 0x22aa44,
  BLU: 0x2255cc,
  YEL: 0xccaa11,
  ORG: 0xcc6611,
  VIO: 0x7733bb,
  BRN: 0x664422,
  PNK: 0xcc4488,
  GRY: 0x888888,
};

// ── Gauge → tube radius mapping (mm² → Three.js units) ──
const GAUGE_RADIUS: Record<string, number> = {
  '0.35mm²': 0.04,
  '0.5mm²': 0.05,
  '0.75mm²': 0.06,
  '1.0mm²': 0.07,
  '1.5mm²': 0.08,
  '2.5mm²': 0.10,
  '4.0mm²': 0.12,
  '6.0mm²': 0.14,
};

// ── Connector type → visual appearance ──
const CONNECTOR_COLORS: Record<string, number> = {
  Connector: 0x333333,
  Ground: 0x1a3a1a,
  Splice: 0x444466,
  Fuse: 0x553311,
};

const SCALE = 0.03; // Scale 2D px coords → 3D world units

/**
 * Build a complete Three.js scene from harness data.
 * This is the core function that creates the 3D model.
 */
function buildHarnessScene(
  data: HarnessData,
  netlist: NetlistRow[]
): THREE.Scene {
  const scene = new THREE.Scene();
  scene.name = 'WireHarness';

  // Root group for the entire harness
  const harnessGroup = new THREE.Group();
  harnessGroup.name = 'HarnessAssembly';

  // Calculate center offset so model is centered at origin
  const avgX = data.connectors.reduce((s, c) => s + c.x, 0) / data.connectors.length;
  const avgY = data.connectors.reduce((s, c) => s + c.y, 0) / data.connectors.length;

  // ── Build connector lookup for wire routing ──
  const connectorMap = new Map<string, Connector>();
  data.connectors.forEach(c => connectorMap.set(c.id, c));

  // Also build a label→id map for linking netlist to connectors
  const labelToConnector = new Map<string, Connector>();
  data.connectors.forEach(c => labelToConnector.set(c.label, c));

  // ══════════════════════════════════════════════
  //  CONNECTORS — Rounded boxes for connectors, spheres for splices
  // ══════════════════════════════════════════════
  for (const connector of data.connectors) {
    const cx = (connector.x - avgX) * SCALE;
    const cy = -(connector.y - avgY) * SCALE; // Flip Y for 3D
    const cz = 0;

    const isSplice = connector.type === 'Splice';
    const baseColor = CONNECTOR_COLORS[connector.type] || 0x333333;

    let mesh: THREE.Mesh;

    if (isSplice) {
      // Splice = small sphere with glow material
      const geo = new THREE.SphereGeometry(0.15, 16, 16);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x6666aa,
        metalness: 0.3,
        roughness: 0.5,
        emissive: 0x333366,
        emissiveIntensity: 0.3,
      });
      mesh = new THREE.Mesh(geo, mat);
      mesh.name = `Splice_${connector.label}`;
    } else {
      // Connector = rounded box
      const w = connector.width * SCALE;
      const h = connector.height * SCALE;
      const d = 0.4; // Depth

      const geo = new THREE.BoxGeometry(w, h, d);
      // Slightly bevel the edges
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        metalness: 0.6,
        roughness: 0.3,
      });
      mesh = new THREE.Mesh(geo, mat);
      mesh.name = `Connector_${connector.label}`;

      // Add a top face accent strip (colored accent)
      const accentGeo = new THREE.BoxGeometry(w * 0.9, h * 0.05, d + 0.01);
      const accentMat = new THREE.MeshStandardMaterial({
        color: 0x00ccff,
        emissive: 0x006688,
        emissiveIntensity: 0.4,
        metalness: 0.8,
        roughness: 0.2,
      });
      const accent = new THREE.Mesh(accentGeo, accentMat);
      accent.position.set(0, h / 2 - h * 0.05, 0);
      mesh.add(accent);

      // Add pin indicators (small cylinders on front face)
      const pinCount = getPinCountFromNetlist(connector.label, netlist);
      for (let p = 0; p < pinCount && p < 6; p++) {
        const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.15, 8);
        const pinMat = new THREE.MeshStandardMaterial({
          color: 0xccaa00,
          metalness: 0.9,
          roughness: 0.1,
        });
        const pin = new THREE.Mesh(pinGeo, pinMat);
        const spacing = w * 0.7 / Math.max(pinCount - 1, 1);
        pin.position.set(
          -w * 0.35 + p * spacing,
          0,
          d / 2 + 0.07
        );
        pin.rotation.x = Math.PI / 2;
        mesh.add(pin);
      }
    }

    mesh.position.set(cx, cy, cz);
    mesh.userData = {
      label: connector.label,
      type: connector.type,
      id: connector.id,
    };

    harnessGroup.add(mesh);
  }

  // ══════════════════════════════════════════════
  //  WIRES — Curved tube geometry with real wire colors
  // ══════════════════════════════════════════════
  for (const wire of data.wires) {
    const sourceConn = connectorMap.get(wire.source);
    const targetConn = connectorMap.get(wire.target);
    if (!sourceConn || !targetConn) continue;

    // Find matching netlist row for color & gauge info
    const netlistRow = netlist.find(n =>
      (n.Wire_ID === wire.id) ||
      (n.From_Ref === sourceConn.label && n.To_Ref === targetConn.label) ||
      (n.From_Ref === targetConn.label && n.To_Ref === sourceConn.label)
    );

    // Start & end points
    const sx = (sourceConn.x - avgX) * SCALE;
    const sy = -(sourceConn.y - avgY) * SCALE;
    const ex = (targetConn.x - avgX) * SCALE;
    const ey = -(targetConn.y - avgY) * SCALE;

    const start = new THREE.Vector3(sx, sy, 0);
    const end = new THREE.Vector3(ex, ey, 0);

    // Create a curved path with a control point (arc upward)
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const distance = start.distanceTo(end);
    // Arc height proportional to distance, alternating direction
    const arcDir = (data.wires.indexOf(wire) % 2 === 0) ? 1 : -1;
    mid.z += distance * 0.2 * arcDir; // Lift wires above the connector plane
    mid.y += distance * 0.05 * arcDir;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    // Wire appearance
    const colorKey = (netlistRow?.Wire_Color ?? '').substring(0, 3).toUpperCase();
    const wireColor = WIRE_COLOR_MAP[colorKey] ?? 0x888888;
    const gaugeKey = netlistRow?.Wire_Gauge ?? '0.5mm²';
    const tubeRadius = GAUGE_RADIUS[gaugeKey] ?? 0.05;

    const tubeGeo = new THREE.TubeGeometry(curve, 32, tubeRadius, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: wireColor,
      metalness: 0.3,
      roughness: 0.6,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.name = `Wire_${wire.id}_${netlistRow?.Wire_Color || 'UNK'}`;
    tubeMesh.userData = {
      wireId: wire.id,
      from: sourceConn.label,
      to: targetConn.label,
      color: netlistRow?.Wire_Color,
      gauge: netlistRow?.Wire_Gauge,
    };

    harnessGroup.add(tubeMesh);
  }

  // ══════════════════════════════════════════════
  //  BASE PLATE — Thin dark surface under the harness
  // ══════════════════════════════════════════════
  const plateWidth = (Math.max(...data.connectors.map(c => c.x)) - Math.min(...data.connectors.map(c => c.x))) * SCALE + 2;
  const plateHeight = (Math.max(...data.connectors.map(c => c.y)) - Math.min(...data.connectors.map(c => c.y))) * SCALE + 2;
  const plateGeo = new THREE.BoxGeometry(plateWidth, plateHeight, 0.05);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    metalness: 0.9,
    roughness: 0.3,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, 0, -0.5);
  plate.name = 'BasePlate';
  harnessGroup.add(plate);

  // ══════════════════════════════════════════════
  //  LIGHTING (embedded in the GLB scene)
  // ══════════════════════════════════════════════
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  ambientLight.name = 'AmbientLight';
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
  dirLight.name = 'DirectionalLight';
  dirLight.position.set(5, 5, 10);
  scene.add(dirLight);

  scene.add(harnessGroup);
  return scene;
}

/**
 * Count how many unique pins a connector has in the netlist
 */
function getPinCountFromNetlist(connectorLabel: string, netlist: NetlistRow[]): number {
  const pins = new Set<string>();
  for (const row of netlist) {
    if (row.From_Ref === connectorLabel && row.From_Pin) pins.add(row.From_Pin);
    if (row.To_Ref === connectorLabel && row.To_Pin) pins.add(row.To_Pin);
  }
  return pins.size || 2; // fallback to 2 pins
}

/**
 * Export a Three.js scene to GLB binary format.
 * Returns a Blob that can be used as a URL or saved as a file.
 */
async function exportSceneToGLB(scene: THREE.Scene): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      scene,
      (result) => {
        // result is an ArrayBuffer for binary GLB
        const blob = new Blob([result as ArrayBuffer], {
          type: 'model/gltf-binary',
        });
        resolve(blob);
      },
      (error) => {
        reject(error);
      },
      { binary: true } // Output as .glb (binary), not .gltf (JSON)
    );
  });
}

// ══════════════════════════════════════════════
//  PUBLIC API
// ══════════════════════════════════════════════

/**
 * Generate a 3D wire harness model (.glb) from harness data.
 *
 * @param data — HarnessData with connectors and wires
 * @param netlist — NetlistRow[] with wire metadata (colors, gauges)
 * @returns Object URL for the generated .glb file (use in <model-viewer src={url}>)
 */
export async function generateHarnessGLB(
  data: HarnessData,
  netlist: NetlistRow[]
): Promise<{ blobUrl: string; blob: Blob; stats: GenerationStats }> {
  const startTime = performance.now();

  // Build the 3D scene
  const scene = buildHarnessScene(data, netlist);

  // Export to GLB
  const blob = await exportSceneToGLB(scene);

  // Create object URL for <model-viewer>
  const blobUrl = URL.createObjectURL(blob);

  const elapsed = performance.now() - startTime;

  const stats: GenerationStats = {
    connectorCount: data.connectors.length,
    wireCount: data.wires.length,
    spliceCount: data.connectors.filter(c => c.type === 'Splice').length,
    fileSizeKB: Math.round(blob.size / 1024),
    generationTimeMs: Math.round(elapsed),
  };

  // Clean up Three.js resources to prevent memory leaks
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });

  return { blobUrl, blob, stats };
}

/**
 * Download a GLB blob as a file
 */
export function downloadGLB(blob: Blob, filename?: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `harness_${Date.now()}.glb`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface GenerationStats {
  connectorCount: number;
  wireCount: number;
  spliceCount: number;
  fileSizeKB: number;
  generationTimeMs: number;
}
