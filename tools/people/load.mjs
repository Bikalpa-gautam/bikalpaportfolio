import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
globalThis.self=globalThis;globalThis.ProgressEvent=class{};
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
export async function glb(p){const b=readFileSync(p),L=new GLTFLoader();await MeshoptDecoder.ready;L.setMeshoptDecoder(MeshoptDecoder);return new Promise((r,j)=>L.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',r,j));}
export {THREE};
