import {readFileSync as r,writeFileSync as w} from 'fs';import {createRequire} from 'module';
const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'meshoptimizer');await S.ready;
const [d,n]=process.argv.slice(2),f=x=>{const b=r(d+'/'+x);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const p=new Float32Array(f('p')),a=new Float32Array(f('a')),i=new Uint32Array(f('i'));
const [o]=S.simplifyWithAttributes(i,p,3,a,5,[.35,.35,.35,.6,.6],null,+n,1,['LockBorder']);w(d+'/o',Buffer.from(o.buffer,o.byteOffset,o.byteLength));
