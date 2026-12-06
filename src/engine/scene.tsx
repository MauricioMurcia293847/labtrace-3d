'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useCursor } from '@react-three/drei';
import { Component, type ReactNode, type ComponentRef, useState, useMemo, useEffect, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace, Vector3, MathUtils, Color, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import type { Lab, Equipment } from '@/types/models';
import { colors } from '@/domain/integration.mjs';
import { Icon } from '@/components/ui';
type SceneProps = {
    lab: Lab;
    equipment: Equipment[];
    selected?: string;
    onSelect: (id: string) => void;
};
type Command = {
    name: string;
    sequence: number;
};
// La cámara depende del tamaño registrado del aula, no de un laboratorio fijo.
export function initialCamera(lab: Lab): [
    number,
    number,
    number
] {
    return [lab.ancho * .95, Math.max(lab.ancho, lab.largo) * .95, lab.largo * 1.05];
}
function SceneReady() {
    const frames = useRef(0);
    useFrame(({ gl, camera, invalidate }) => {
        frames.current++;
        if (frames.current < 3)
            invalidate();
        if (frames.current >= 3) {
            gl.domElement.dataset.sceneReady = 'true';
            gl.domElement.dataset.cameraPosition = JSON.stringify(camera.position.toArray());
        }
    });
    return null;
}
function Box({ position, size, color, shadow = true }: {
    position: [
        number,
        number,
        number
    ];
    size: [
        number,
        number,
        number
    ];
    color: string;
    shadow?: boolean;
}) {
    return <mesh position={position} castShadow={shadow} receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.72}/></mesh>;
}
// Una textura pequeña reemplaza HTML por equipo; solo se muestra al señalar o seleccionar.
function StationLabel({ text, selected }: {
    text: string;
    selected: boolean;
}) {
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 112;
        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('Canvas 2D no disponible.');
        context.fillStyle = selected ? '#67dce8' : '#122638';
        context.beginPath();
        context.roundRect(0, 0, 512, 112, 18);
        context.fill();
        context.font = '600 42px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = selected ? '#08212a' : '#eef8fc';
        context.fillText(text, 256, 57, 474);
        const map = new CanvasTexture(canvas);
        map.colorSpace = SRGBColorSpace;
        return map;
    }, [text, selected]);
    useEffect(() => () => texture.dispose(), [texture]);
    return <sprite position={[0, 1.8, 0]} scale={[1.45, .317, 1]}><spriteMaterial map={texture} transparent depthTest={false} toneMapped={false}/></sprite>;
}
function Station({ equipment, selected, onSelect, labels }: {
    equipment: Equipment;
    selected: boolean;
    onSelect: () => void;
    labels: boolean;
}) {
    const [hovered, setHovered] = useState(false);
    useCursor(hovered);
    const group = useRef<Group>(null), status = useRef<Mesh>(null);
    const color = colors[equipment.estado_visual as keyof typeof colors] ?? colors.desconocido;
    const targetColor = useMemo(() => new Color(color), [color]);
    const [initialColor] = useState(color);
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // La animación invalida únicamente sus cuadros de transición; la escena queda en reposo después.
    useFrame((state, delta) => {
        if (!group.current)
            return;
        const target = selected ? 1.025 : 1;
        const next = reducedMotion ? target : MathUtils.damp(group.current.scale.x, target, 12, delta);
        group.current.scale.setScalar(next);
        const material = status.current?.material as MeshStandardMaterial | undefined;
        if (material && Math.abs(material.color.r - targetColor.r) + Math.abs(material.color.g - targetColor.g) + Math.abs(material.color.b - targetColor.b) > .002) {
            material.color.lerp(targetColor, Math.min(delta * 10, 1));
            state.invalidate();
        }
        if (Math.abs(next - target) > .0005)
            state.invalidate();
    });
    return <group ref={group} position={[equipment.posicion_x, 0, equipment.posicion_z]} rotation={[0, equipment.rotacion * Math.PI / 180, 0]} onPointerOver={e => {
        e.stopPropagation();
        setHovered(true);
    }} onPointerOut={() => setHovered(false)} onClick={e => {
        e.stopPropagation();
        onSelect();
    }}>
 <Box position={[0, .77, 0]} size={[1.5, .085, .78]} color={selected ? '#a8d3d5' : '#a49c88'}/>
 {[-.62, .62].map(x => <group key={x}><Box position={[x, .38, 0]} size={[.055, .75, .055]} color="#34434f"/><Box position={[x, .055, 0]} size={[.09, .07, .61]} color="#263642"/></group>)}
 <Box position={[0, .57, -.26]} size={[1.2, .07, .055]} color="#34434f"/>
 <Box position={[-.1, 1.14, -.18]} size={[.74, .46, .055]} color="#172631"/>
 <Box position={[-.1, 1.15, -.146]} size={[.67, .37, .015]} color="#213f52" shadow={false}/>
 <Box position={[-.1, .86, -.18]} size={[.31, .025, .17]} color="#293e4b"/><Box position={[-.1, .96, -.18]} size={[.055, .24, .06]} color="#3b5360"/>
 <mesh ref={status} position={[-.1, .986, -.133]}><boxGeometry args={[.58, .018, .012]}/><meshStandardMaterial color={initialColor} emissive={color} emissiveIntensity={.2}/></mesh>
 <Box position={[-.15, .83, .16]} size={[.55, .025, .19]} color="#233440" shadow={false}/>
 {[-.055, 0, .055].map(z => <Box key={z} position={[-.15, .845, .16 + z]} size={[.47, .006, .009]} color="#75868c" shadow={false}/>)}
 <mesh position={[.29, .84, .17]} scale={[.06, .025, .09]}><sphereGeometry args={[1, 8, 6]}/><meshStandardMaterial color="#263943"/></mesh>
 <Box position={[.59, 1, -.13]} size={[.21, .38, .37]} color="#24333d"/>
 <Box position={[.59, 1.11, .06]} size={[.14, .018, .012]} color="#71828b" shadow={false}/>
 <mesh position={[.64, 1.04, .066]}><sphereGeometry args={[.013, 8, 6]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.4}/></mesh>
 <Box position={[0, .44, .83]} size={[.48, .085, .43]} color="#304957"/>
 <Box position={[0, .71, 1.02]} size={[.46, .49, .065]} color="#304957"/>
 <Box position={[0, .22, .83]} size={[.055, .4, .055]} color="#65737a"/>
 {[0, Math.PI / 3, Math.PI * 2 / 3].map(angle => <group key={angle} position={[0, .05, .83]} rotation={[0, angle, 0]}><Box position={[0, 0, 0]} size={[.53, .035, .04]} color="#4a5c65"/></group>)}
 {(selected || hovered) && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .016, .35]}><ringGeometry args={[.96, 1.015, 48]}/><meshBasicMaterial color={selected ? '#6ee7ef' : '#a8bdc7'} transparent opacity={.9}/></mesh>}
 {(selected || hovered || labels) && <StationLabel text={equipment.codigo} selected={selected}/>}
 </group>;
}
// Arquitectura abierta en dos lados para que paredes y ventanas no oculten estaciones.
function Room({ lab, equipment }: {
    lab: Lab;
    equipment: Equipment[];
}) {
    const w = lab.ancho, l = lab.largo;
    const extra = w >= 8 && l >= 8 && !equipment.some(e => Math.abs(e.posicion_x - w / 2 + 1) < 1.8 && Math.abs(e.posicion_z + l / 2 - 1) < 1.8);
    return <group><Box position={[0, -.12, 0]} size={[w, .22, l]} color="#52616a"/><Box position={[0, -.005, 0]} size={[w - .15, .015, l - .15]} color="#869091" shadow={false}/>
 <Box position={[0, 1.05, -l / 2]} size={[w, 2.1, .13]} color="#667c86"/><Box position={[-w / 2, .48, 0]} size={[.13, .96, l]} color="#667c86"/>
 <Box position={[0, .09, -l / 2 + .08]} size={[w, .18, .05]} color="#3b515e"/><Box position={[-w / 2 + .08, .09, 0]} size={[.05, .18, l]} color="#3b515e"/>
 {[-1, 1].map(side => <group key={side} position={[side * w * .31, 1.44, -l / 2 + .09]}><Box position={[0, 0, 0]} size={[Math.min(2.1, w * .2), .92, .045]} color="#253d4b"/><Box position={[0, .02, .03]} size={[Math.min(1.97, w * .18), .76, .015]} color="#a0c5cc" shadow={false}/><Box position={[0, 0, .05]} size={[.035, .86, .025]} color="#456270"/></group>)}
 <Box position={[0, 1.46, -l / 2 + .1]} size={[Math.min(3, w * .27), .92, .05]} color="#c1cdcc"/><Box position={[0, .97, -l / 2 + .15]} size={[Math.min(3, w * .27), .035, .1]} color="#435d67"/>
 {Array.from({ length: Math.min(12, Math.floor(w / 2)) }, (_, i) => <Box key={'x' + i} position={[-w / 2 + (i + 1) * 2, .006, 0]} size={[.009, .008, l - .15]} color="#738487" shadow={false}/>)}
 {Array.from({ length: Math.min(12, Math.floor(l / 2)) }, (_, i) => <Box key={'z' + i} position={[0, .007, -l / 2 + (i + 1) * 2]} size={[w - .15, .008, .009]} color="#738487" shadow={false}/>)}
 <group position={[-w / 2 + .08, .75, l / 2 - .8]}><Box position={[0, 0, 0]} size={[.05, 1.5, .95]} color="#354b59"/><Box position={[.04, 0, 0]} size={[.025, 1.36, .8]} color="#74909a"/><Box position={[.08, -.1, -.25]} size={[.04, .045, .13]} color="#a7b9bd"/></group>
 {extra && <group position={[w / 2 - .65, 0, -l / 2 + .65]}><mesh position={[0, .2, 0]} castShadow><cylinderGeometry args={[.22, .16, .4, 10]}/><meshStandardMaterial color="#41555c"/></mesh><mesh position={[0, .72, 0]} castShadow scale={[.35, .55, .3]}><icosahedronGeometry args={[1, 0]}/><meshStandardMaterial color="#4f7b70"/></mesh></group>}
 </group>;
}
function CameraRig({ lab, command }: {
    lab: Lab;
    command: Command;
}) {
    const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
    const { camera, invalidate } = useThree();
    useEffect(() => {
        const orbit = controls.current;
        if (!orbit)
            return;
        const offset = camera.position.clone().sub(orbit.target);
        if (command.name === 'reset') {
            camera.position.set(...initialCamera(lab));
            orbit.target.set(0, .5, 0);
        }
        else if (command.name === 'in' || command.name === 'out') {
            const distance = offset.length();
            const next = MathUtils.clamp(distance * (command.name === 'in' ? .82 : 1.22), 3, Math.max(lab.ancho, lab.largo) * 4);
            camera.position.copy(orbit.target).add(offset.setLength(next));
        }
        else if (command.name === 'left' || command.name === 'right') {
            offset.applyAxisAngle(new Vector3(0, 1, 0), command.name === 'left' ? .22 : -.22);
            camera.position.copy(orbit.target).add(offset);
        }
        else if (command.name.startsWith('pan')) {
            const step = new Vector3(command.name === 'panLeft' ? -.5 : command.name === 'panRight' ? .5 : 0, 0, command.name === 'panUp' ? -.5 : command.name === 'panDown' ? .5 : 0);
            orbit.target.add(step);
            camera.position.add(step);
        }
        orbit.update();
        invalidate();
    }, [command, lab, camera, invalidate]);
    return <OrbitControls ref={controls} makeDefault target={[0, .5, 0]} minDistance={3} maxDistance={Math.max(lab.ancho, lab.largo) * 4} maxPolarAngle={Math.PI / 2.08} enableDamping dampingFactor={.12}/>;
}
class Boundary extends Component<{
    children: ReactNode;
}, {
    failed: boolean;
}> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? <div className="empty"><h2>No se pudo iniciar WebGL</h2><p>Utiliza la vista de listado para consultar los mismos datos.</p></div> : this.props.children;
    }
}
// Las coordenadas y rotaciones vienen de Supabase; el color integrado ya considera Atlas.
export default function Scene({ lab, equipment, selected, onSelect }: SceneProps) {
    const [command, setCommand] = useState<Command>({ name: 'reset', sequence: 0 }), [labels, setLabels] = useState(false);
    const act = (name: string) => setCommand(c => ({ name, sequence: c.sequence + 1 }));
    return <Boundary><div className="scene"><div className="scene-controls"><button className="secondary camera-reset" onClick={() => act('reset')}><Icon name="rotate" size={16}/>Restablecer cámara</button><div className="scene-tools"><button className="secondary icon-button" aria-label="Acercar" onClick={() => act('in')}><Icon name="zoomIn" size={18}/></button><button className="secondary icon-button" aria-label="Alejar" onClick={() => act('out')}><Icon name="zoomOut" size={18}/></button><button className="secondary icon-button" aria-label="Girar a la izquierda" onClick={() => act('left')}><Icon name="rotate" size={18}/></button><button className={'secondary labels-button ' + (labels ? 'is-active' : '')} aria-pressed={labels} onClick={() => setLabels(!labels)}><Icon name="eye" size={17}/>Etiquetas</button></div><select aria-label="Seleccionar equipo en escena" className="scene-select" value={selected ?? ''} onChange={e => onSelect(e.target.value)}><option value="">Selecciona un equipo</option>{equipment.map(e => <option key={e.id} value={e.id}>{e.codigo}</option>)}</select></div><div className="scene-viewport" tabIndex={0} role="group" aria-label="Vista tridimensional. Flechas para girar y acercar; Mayús y flechas para desplazar; Inicio para restablecer." onKeyDown={e => {
            const map: Record<string, string> = e.shiftKey ? { ArrowLeft: 'panLeft', ArrowRight: 'panRight', ArrowUp: 'panUp', ArrowDown: 'panDown' } : { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'in', ArrowDown: 'out', '+': 'in', '-': 'out', Home: 'reset' };
            if (map[e.key]) {
                e.preventDefault();
                act(map[e.key]);
            }
        }}><Canvas shadows frameloop="demand" dpr={[1, 1.5]} camera={{ position: initialCamera(lab), fov: 42, near: .1, far: 800 }} fallback={<p>WebGL no está disponible. Utiliza la vista de listado.</p>}><SceneReady /><color attach="background" args={['#101e2c']}/><ambientLight intensity={.85}/><hemisphereLight args={['#d5eef2', '#243845', 1.15]}/><directionalLight position={[5, 12, 7]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-lab.ancho} shadow-camera-right={lab.ancho} shadow-camera-top={lab.largo} shadow-camera-bottom={-lab.largo} shadow-normalBias={.035}/><Room lab={lab} equipment={equipment}/>{equipment.map(e => <Station key={e.id} equipment={e} selected={e.id === selected} labels={labels} onSelect={() => onSelect(e.id)}/>)}<CameraRig lab={lab} command={command}/></Canvas></div><div className="scene-hint">Arrastra para girar <span>·</span> Rueda para acercar <span>·</span> Botón derecho para desplazar</div></div></Boundary>;
}
