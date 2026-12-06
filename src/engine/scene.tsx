'use client';
import {Canvas} from '@react-three/fiber';
import {OrbitControls,Html,Grid} from '@react-three/drei';
import {Component,type ReactNode,useState} from 'react';
import type {Lab,Equipment} from '@/types/models';
import {colors} from '@/domain/integration.mjs';
function Box({position,size,color}:{position:[number,number,number];size:[number,number,number];color:string}){return <mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={0.65}/></mesh>;}
function Station({equipment,selected,onSelect}:{equipment:Equipment;selected:boolean;onSelect:()=>void}){
 const color=colors[equipment.estado_visual as keyof typeof colors]??colors.desconocido;
 return <group position={[equipment.posicion_x,0,equipment.posicion_z]} rotation={[0,equipment.rotacion*Math.PI/180,0]} onClick={e=>{e.stopPropagation();onSelect();}}>
 <Box position={[0,0.8,0]} size={[1.5,0.09,0.75]} color={selected?'#38bdf8':'#334c64'}/>
 {[-0.63,0.63].map(x=>[-0.25,0.25].map(z=><Box key={x+':'+z} position={[x,0.4,z]} size={[0.06,0.8,0.06]} color="#63788d"/>))}
 <Box position={[0,1.2,-0.15]} size={[0.7,0.44,0.06]} color="#101b2c"/><Box position={[0,1.2,-0.11]} size={[0.62,0.36,0.015]} color={color}/>
 <Box position={[0,0.98,-0.15]} size={[0.06,0.3,0.07]} color="#61758a"/><Box position={[0,0.87,0.16]} size={[0.55,0.03,0.18]} color="#8a9bad"/>
 <Box position={[0.56,1.02,-0.1]} size={[0.22,0.38,0.4]} color="#162439"/>
 <Box position={[0,0.48,0.85]} size={[0.52,0.09,0.5]} color="#273c53"/><Box position={[0,0.76,1.06]} size={[0.52,0.52,0.08]} color="#273c53"/>
 <Box position={[0,0.24,0.85]} size={[0.08,0.48,0.08]} color="#71869b"/>
 <Html position={[0,1.75,0]} center distanceFactor={15}><button className={'station-label '+(selected?'selected':'')} onClick={onSelect}>{equipment.codigo}</button></Html>
 </group>;
}
class Boundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){return this.state.failed?<div className="empty"><h2>No se pudo iniciar WebGL</h2><p>Utiliza la vista de listado para consultar los mismos datos.</p></div>:this.props.children;}}
export default function Scene({lab,equipment,selected,onSelect}:{lab:Lab;equipment:Equipment[];selected?:string;onSelect:(id:string)=>void}){
 const [reset,setReset]=useState(0);
 return <Boundary><div className="scene"><button className="camera-reset secondary" onClick={()=>setReset(reset+1)}>↺ Restablecer cámara</button><Canvas key={reset} shadows dpr={[1,1.5]} camera={{position:[lab.ancho,Math.max(lab.ancho,lab.largo),lab.largo],fov:45}} fallback={<p>WebGL no está disponible. Utiliza la vista de listado.</p>}><color attach="background" args={['#0d1829']}/><ambientLight intensity={1.3}/><directionalLight position={[5,15,5]} intensity={2} castShadow/><Box position={[0,-0.12,0]} size={[lab.ancho,0.2,lab.largo]} color="#1c3044"/><Box position={[0,1,-lab.largo/2]} size={[lab.ancho,2,0.12]} color="#253d54"/><Box position={[-lab.ancho/2,0.55,0]} size={[0.12,1.1,lab.largo]} color="#253d54"/><Grid position={[0,0.005,0]} args={[lab.ancho,lab.largo]} cellColor="#2d5265" sectionColor="#447185" fadeDistance={80}/>{equipment.map(e=><Station key={e.id} equipment={e} selected={e.id===selected} onSelect={()=>onSelect(e.id)}/>)}<OrbitControls makeDefault target={[0,0,0]} minDistance={3} maxDistance={100} maxPolarAngle={Math.PI/2.05}/></Canvas><div className="scene-hint">Arrastra para girar · Rueda para zoom · Botón derecho para desplazar</div></div></Boundary>;
}
