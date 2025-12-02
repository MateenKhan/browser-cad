import React, { useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, TransformControls, Grid, Text, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from './store';
import { generateGCode } from './GCodeGenerator';
import { 
  Box, Circle, Type, FileCode, Trash2, 
  Group, Ungroup, Ruler, Download, MousePointer2 
} from 'lucide-react';

// --- COMPONENTS ---

const RenderObject = ({ data }) => {
  const { selectObject, mode, addMeasurePoint, selectedIds } = useStore();
  const isSelected = selectedIds.includes(data.id);
  const meshRef = useRef();

  const handleClick = (e) => {
    e.stopPropagation();
    if (mode === 'measure') {
      addMeasurePoint(e.point);
    } else {
      selectObject(data.id, e.shiftKey);
    }
  };

  const material = <meshStandardMaterial color={isSelected ? "#ff0055" : data.color} />;

  return (
    <group 
      position={data.position} 
      rotation={data.rotation} 
      scale={data.scale}
      onClick={handleClick}
      ref={meshRef}
    >
      {data.type === 'cube' && <mesh><boxGeometry />{material}</mesh>}
      {data.type === 'sphere' && <mesh><sphereGeometry args={[0.6, 32, 32]} />{material}</mesh>}
      {data.type === 'cylinder' && <mesh><cylinderGeometry args={[0.5, 0.5, 1, 32]} />{material}</mesh>}
      {data.type === 'text' && (
        <Text font="https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxM.woff" fontSize={1} color={data.color} anchorX="center" anchorY="middle">
          {data.text}
        </Text>
      )}
    </group>
  );
};

const Transformer = () => {
  const { selectedIds, objects, updateObject, mode } = useStore();
  const selectedObject = objects.find(o => o.id === selectedIds[0]);

  if (selectedIds.length !== 1 || !selectedObject || mode === 'measure') return null;

  return (
    <TransformControls
      object={undefined}
      position={selectedObject.position}
      rotation={selectedObject.rotation}
      scale={selectedObject.scale}
      onObjectChange={(e) => {
        if(e?.target?.object) {
           const o = e.target.object;
           updateObject(selectedObject.id, {
             position: [o.position.x, o.position.y, o.position.z],
             rotation: [o.rotation.x, o.rotation.y, o.rotation.z],
             scale: [o.scale.x, o.scale.y, o.scale.z]
           });
        }
      }}
    />
  );
};

const MeasureTool = () => {
  const { measurePoints } = useStore();
  if (measurePoints.length < 2) return null;

  const p1 = new THREE.Vector3(...Object.values(measurePoints[0]));
  const p2 = new THREE.Vector3(...Object.values(measurePoints[1]));
  const distance = p1.distanceTo(p2).toFixed(2);
  const mid = p1.clone().add(p2).multiplyScalar(0.5);

  return (
    <group>
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={2}
            array={new Float32Array([...p1.toArray(), ...p2.toArray()])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="yellow" linewidth={2} />
      </line>
      <Html position={mid.toArray()}>
        <div style={{ background: 'black', color: 'yellow', padding: '2px 5px', borderRadius: '4px' }}>
          {distance}m
        </div>
      </Html>
    </group>
  );
};

// --- UI OVERLAY ---

const Toolbar = () => {
  const store = useStore();
  
  const handleExport = () => {
    const code = generateGCode(store.objects);
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "design.gcode";
    a.click();
    alert("G-Code Generated & Downloaded!");
  };

  return (
    <div className="absolute top-4 left-4 right-4 flex flex-wrap gap-2 pointer-events-none">
      <div className="bg-gray-800 p-2 rounded-lg shadow-xl flex gap-2 pointer-events-auto">
        <button onClick={() => store.addObject('cube')} className="btn"><Box size={20} /></button>
        <button onClick={() => store.addObject('sphere')} className="btn"><Circle size={20} /></button>
        <button onClick={() => store.addObject('cylinder')} className="btn"><Box size={20} className="rounded-full" /></button>
        <button onClick={() => {
             const text = prompt("Enter Text", "BrowserCAD");
             if(text) store.addObject('text', { text });
        }} className="btn"><Type size={20} /></button>
      </div>

      <div className="bg-gray-800 p-2 rounded-lg shadow-xl flex gap-2 pointer-events-auto">
        <button onClick={() => store.setMode('select')} className={`btn ${store.mode === 'select' ? 'bg-blue-600' : ''}`}><MousePointer2 size={20}/></button>
        <button onClick={() => store.setMode('measure')} className={`btn ${store.mode === 'measure' ? 'bg-blue-600' : ''}`}><Ruler size={20}/></button>
      </div>

      <div className="bg-gray-800 p-2 rounded-lg shadow-xl flex gap-2 pointer-events-auto ml-auto">
        <button onClick={store.groupSelected} className="btn"><Group size={20}/></button>
        <button onClick={store.ungroupSelected} className="btn"><Ungroup size={20}/></button>
        <button onClick={store.deleteSelected} className="btn text-red-400 hover:bg-red-900"><Trash2 size={20}/></button>
      </div>

      <div className="absolute bottom-[-80vh] right-0 bg-gray-800 p-2 rounded-lg shadow-xl flex gap-2 pointer-events-auto">
        <button onClick={handleExport} className="btn bg-green-700 hover:bg-green-600 text-white flex items-center gap-2">
           <FileCode size={20} /> Generate G-Code
        </button>
      </div>
    </div>
  );
};

// --- MAIN LAYOUT ---

export default function App() {
  const { objects, mode } = useStore();

  return (
    <div className="w-full h-screen bg-gray-900 text-white overflow-hidden">
      <Canvas shadows camera={{ position: [8, 8, 8], fov: 45 }}>
        <color attach="background" args={['#1a1a1a']} />
        
        {/* Environment */}
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} castShadow />
        <Grid args={[20, 20]} cellColor="white" sectionColor="gray" fadeDistance={30} />
        <axesHelper args={[5]} />
        
        {/* Interactive Controls */}
        <OrbitControls makeDefault />
        <Transformer />
        <MeasureTool />

        {/* Scene Objects */}
        {objects.map(obj => (
          <RenderObject key={obj.id} data={obj} />
        ))}
      </Canvas>

      <Toolbar />
      
      {/* Instructions / Status */}
      <div className="absolute bottom-4 left-4 text-sm text-gray-400 pointer-events-none select-none">
        <p>Mode: <span className="text-white font-bold uppercase">{mode}</span></p>
        <p>Left Click: Select | Shift+Click: Multi Select</p>
        <p>Right Click: Rotate View</p>
      </div>
      
      <style>{`
        .btn {
          padding: 8px;
          border-radius: 6px;
          background: #374151;
          color: white;
          transition: 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .btn:hover { background: #4b5563; }
        .btn:active { transform: scale(0.95); }
      `}</style>
    </div>
  );
}