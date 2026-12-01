import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { OBJExporter } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/OBJExporter.js";
import { GLTFExporter } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js";
import { STLExporter } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/STLExporter.js";

const $ = selector => document.querySelector(selector);
const htmlEditor = $("#htmlEditor"), cssEditor = $("#cssEditor"), jsEditor = $("#jsEditor");
const preview = $("#preview"), emptyState = $("#emptyState");
const example = {
html: `<div id="scene"></div>`,
css: `html,body,#scene{width:100%;height:100%;margin:0;overflow:hidden;background:#080d15}
canvas{display:block;width:100%;height:100%}`,
js: `import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d15);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
camera.position.set(4, 3, 6);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.querySelector("#scene").appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x526078, 2));
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(4, 6, 5);
scene.add(light);
const body = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 1.2), new THREE.MeshStandardMaterial({ color: 0x4c8dff, roughness: 0.45, metalness: 0.2 }));
body.name = "Blue_Block";
scene.add(body);
const top = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.8, 4), new THREE.MeshStandardMaterial({ color: 0xffb454 }));
top.name = "Top_Piece";
top.position.y = 1.1;
top.rotation.y = Math.PI / 4;
scene.add(top);
window.exportScene = scene;
function animate() {
  requestAnimationFrame(animate);
  body.rotation.y += 0.004;
  renderer.render(scene, camera);
}
animate();
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});`
};
htmlEditor.value = example.html;
cssEditor.value = example.css;
jsEditor.value = example.js;

function notify(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => $("#toast").classList.remove("show"), 3200);
}
function setStatus(message) {
  $("#editorStatus").textContent = message;
}
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(item => item.classList.toggle("active", item === tab));
  ["html","css","js"].forEach(key => $(`#${key}Editor`).hidden = key !== tab.dataset.tab);
}));
$("#loadExample").addEventListener("click", () => {
  htmlEditor.value = example.html; cssEditor.value = example.css; jsEditor.value = example.js;
  notify("Contoh berhasil dimuat");
});
function buildPreviewDocument() {
  const css = cssEditor.value.replace(/<\/style/gi, "<\\/style");
  const js = jsEditor.value.replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${htmlEditor.value}
<script type="module">
window.addEventListener("error",event=>parent.postMessage({type:"preview-error",message:event.message},"*"));
window.addEventListener("unhandledrejection",event=>parent.postMessage({type:"preview-error",message:String(event.reason)},"*"));
try{${js}parent.postMessage({type:"preview-ready"},"*")}catch(error){parent.postMessage({type:"preview-error",message:error.message},"*")}
<\/script></body></html>`;
}
function render() {
  setStatus("Rendering...");
  $("#previewStatus").textContent = "Menjalankan kode...";
  emptyState.style.display = "none";
  preview.srcdoc = buildPreviewDocument();
}
$("#runButton").addEventListener("click", render);
window.addEventListener("message", event => {
  if (event.source !== preview.contentWindow) return;
  if (event.data?.type === "preview-ready") {
    setStatus("Render selesai");
    $("#previewStatus").textContent = "Preview aktif";
  }
  if (event.data?.type === "preview-error") {
    setStatus("Ada error");
    $("#previewStatus").textContent = `Error: ${event.data.message}`;
    notify(`Preview error: ${event.data.message}`);
  }
});
function getScene() {
  const scene = preview.contentWindow?.exportScene;
  if (!scene?.isScene) throw new Error("Scene Three.js tidak ditemukan. Tetapkan window.exportScene = scene.");
  scene.updateMatrixWorld(true);
  return scene;
}
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function makeMtl(scene) {
  const materials = new Map();
  scene.traverse(object => {
    if (!object.isMesh || !object.material) return;
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material, index) => {
      materials.set((material.name || `material_${material.id}_${index}`).replace(/\s+/g, "_"), material);
    });
  });
  let output = "# Generated by 3D Script Converter\n";
  for (const [name, material] of materials) {
    const color = material.color || new THREE.Color(0.8,0.8,0.8);
    const r=color.r.toFixed(5),g=color.g.toFixed(5),b=color.b.toFixed(5);
    output += `\nnewmtl ${name}\nKa ${r} ${g} ${b}\nKd ${r} ${g} ${b}\nKs 0.2 0.2 0.2\nNs ${Math.max(0,(1-(material.roughness ?? .5))*100).toFixed(3)}\nd ${(material.opacity ?? 1).toFixed(5)}\nillum 2\n`;
  }
  return output;
}
async function exportModel() {
  const scene = getScene();
  const format = $("#modelFormat").value;
  setStatus(`Export ${format.toUpperCase()}...`);
  if (format === "obj") {
    const obj = `mtllib scene.mtl\n${new OBJExporter().parse(scene)}`;
    const zip = new JSZip();
    zip.file("scene.obj", obj);
    zip.file("scene.mtl", makeMtl(scene));
    zip.file("README.txt", "Letakkan scene.obj dan scene.mtl dalam folder yang sama.\n");
    saveBlob(await zip.generateAsync({type:"blob"}), "3d-model-obj-mtl.zip");
  } else if (format === "fbx") {
    const { FBXExporter } = await import("https://esm.sh/@needle-tools/fbx-exporter");
    const exporter = new FBXExporter();
    const result = await exporter.export(scene);
    saveBlob(new Blob([result], {type:"application/octet-stream"}), "scene.fbx");
  } else if (format === "glb") {
    const result = await new GLTFExporter().parseAsync(scene, {binary:true,onlyVisible:true});
    saveBlob(new Blob([result], {type:"model/gltf-binary"}), "scene.glb");
  } else if (format === "stl") {
    const result = new STLExporter().parse(scene, {binary:true});
    saveBlob(new Blob([result], {type:"model/stl"}), "scene.stl");
  }
  setStatus("Export selesai");
  notify(`${format.toUpperCase()} berhasil diekspor`);
}
$("#modelExport").addEventListener("click", () => exportModel().catch(error => notify(error.message)));
$("#exportButton").addEventListener("click", () => exportModel().catch(error => notify(error.message)));

async function capturePreview() {
  if (!preview.contentDocument?.body) throw new Error("Render preview terlebih dahulu.");
  if (!window.html2canvas) throw new Error("Library screenshot belum termuat.");
  const doc = preview.contentDocument;
  const width = Math.max(doc.documentElement.scrollWidth, doc.body.scrollWidth, preview.clientWidth);
  const height = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight, preview.clientHeight);
  return html2canvas(doc.body, {
    backgroundColor: null, useCORS: true, scale: 2,
    width, height, windowWidth: width, windowHeight: height,
    onclone: cloned => { cloned.documentElement.style.overflow = "hidden"; }
  });
}
$("#imageExport").addEventListener("click", async () => {
  try {
    const canvas = await capturePreview();
    const format = $("#imageFormat").value;
    const mime = format === "jpeg" ? "image/jpeg" : `image/${format}`;
    canvas.toBlob(blob => {
      if (!blob) return notify("Gagal membuat gambar");
      saveBlob(blob, `preview.${format}`);
      notify(`Gambar ${format.toUpperCase()} berhasil diekspor`);
    }, mime, 0.94);
  } catch (error) { notify(error.message); }
});

$("#videoExport").addEventListener("click", async () => {
  let stream, recorder;
  try {
    if (!window.MediaRecorder) throw new Error("Browser ini tidak mendukung MediaRecorder.");
    const duration = Number($("#videoDuration").value);
    const fps = Number($("#videoFps").value);
    const source = preview.contentDocument?.body;
    if (!source) throw new Error("Render preview terlebih dahulu.");
    const width = Math.max(640, preview.clientWidth);
    const height = Math.max(360, preview.clientHeight);
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    const draw = async () => {
      const frame = await html2canvas(source, {backgroundColor:"#080d15",scale:1,width,height,windowWidth:width,windowHeight:height});
      ctx.clearRect(0,0,width,height);
      ctx.drawImage(frame,0,0,width,height);
    };
    await draw();
    stream = canvas.captureStream(fps);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    recorder = new MediaRecorder(stream, {mimeType});
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      saveBlob(new Blob(chunks,{type:"video/webm"}), "preview-video.webm");
      stream.getTracks().forEach(track => track.stop());
      setStatus("Rekaman selesai");
      notify("Video WebM berhasil dibuat");
    };
    recorder.start();
    setStatus("Merekam preview...");
    $("#previewStatus").textContent = `Recording ${duration}s`;
    const interval = setInterval(() => {
      if (recorder.state !== "recording") return clearInterval(interval);
      html2canvas(source,{backgroundColor:"#080d15",scale:1,width,height,windowWidth:width,windowHeight:height})
        .then(frame => ctx.drawImage(frame,0,0,width,height))
        .catch(() => {});
    }, Math.max(1000/fps, 100));
    setTimeout(() => {
      clearInterval(interval);
      if (recorder.state === "recording") recorder.stop();
    }, duration * 1000);
  } catch (error) {
    stream?.getTracks().forEach(track => track.stop());
    notify(error.message);
  }
});
if (window.lucide) window.lucide.createIcons();
