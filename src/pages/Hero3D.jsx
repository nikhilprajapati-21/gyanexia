import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json";
import heroStudent from "../assets/hero-student.png";

const letters = "GYANEXIA".split("");

const Hero3D = () => {
  const stageRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    let renderer;
    let frameId;
    let observer;
    let isVisible = true;
    let isDocumentVisible = !document.hidden;
    const mouse = { x: 0, y: 0 };

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(0, 1.4, 17);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      stage.prepend(renderer.domElement);

      const word = new THREE.Group();
      const accents = new THREE.Group();
      scene.add(word, accents);

      scene.add(new THREE.HemisphereLight(0xf8edff, 0x2c2259, 2.8));
      const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
      keyLight.position.set(-5, 7, 8);
      keyLight.castShadow = true;
      scene.add(keyLight);
      const pinkLight = new THREE.PointLight(0xff91c9, 23, 24);
      pinkLight.position.set(5, 1, 6);
      scene.add(pinkLight);
      const purpleLight = new THREE.PointLight(0x8d6cff, 20, 20);
      purpleLight.position.set(-6, 3, 3);
      scene.add(purpleLight);

      const font = new FontLoader().parse(fontData);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x8664df,
        metalness: 0.2,
        roughness: 0.18,
        clearcoat: 0.72,
        clearcoatRoughness: 0.17,
      });
      const letterMeshes = [];
      let cursor = -8;
      letters.forEach((letter, index) => {
        const geometry = new TextGeometry(letter, {
          font,
          size: 2.25,
          depth: 0.46,
          curveSegments: 8,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.045,
          bevelSegments: 3,
        });
        geometry.computeBoundingBox();
        const width = geometry.boundingBox.max.x - geometry.boundingBox.min.x;
        const mesh = new THREE.Mesh(geometry, material.clone());
        mesh.material.color.setHSL(0.72 + index * 0.006, 0.65, 0.61 - index * 0.01);
        mesh.position.set(cursor, 0, index % 2 ? -0.1 : 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        word.add(mesh);
        letterMeshes.push(mesh);
        cursor += width + 0.12;
      });
      word.position.x = -cursor / 2 + 0.5;
      word.rotation.x = -0.11;

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(31, 7),
        new THREE.ShadowMaterial({ color: 0x372a73, opacity: 0.18 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, -2.3, -0.2);
      ground.receiveShadow = true;
      scene.add(ground);

      const addAccent = (geometry, color, position, rotation, scale = 1) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.22 }));
        mesh.position.set(...position);
        mesh.rotation.set(...rotation);
        mesh.scale.setScalar(scale);
        accents.add(mesh);
        return mesh;
      };
      const book = new THREE.Group();
      const bookLeft = addAccent(new THREE.BoxGeometry(0.68, 0.08, 0.9), 0xffa3bf, [-6.7, 2.65, 0], [0.3, 0, 0.26]);
      const bookRight = addAccent(new THREE.BoxGeometry(0.68, 0.08, 0.9), 0xb39aff, [-5.35, 2.65, 0], [0.3, 0, -0.26]);
      book.add(bookLeft, bookRight); scene.add(book);
      addAccent(new THREE.CylinderGeometry(0.34, 0.34, 0.66, 32), 0xf6c65c, [6.5, 2.25, 0], [0, 0, 0]);
      addAccent(new THREE.TorusGeometry(0.42, 0.11, 12, 24), 0xf6c65c, [6.5, 2.66, 0], [Math.PI / 2, 0, 0]);
      addAccent(new THREE.SphereGeometry(0.33, 20, 16), 0xffd869, [7.55, 0.92, 0], [0, 0, 0]);
      addAccent(new THREE.ConeGeometry(0.35, 0.9, 16), 0x78c9e5, [-7.25, 0.6, 0], [0, 0, -0.6]);
      ["π", "∑", "+", "✦"].forEach((symbol, index) => {
        const geometry = new TextGeometry(symbol, { font, size: 0.62, depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.01, bevelSegments: 2 });
        addAccent(geometry, [0x5464b5, 0xf092b9, 0xffba63, 0x8d6cdf][index], [[-4.7, 2.05, 0], [4.45, 2.25, 0], [3.9, -1.6, 0], [-3.9, -1.45, 0]][index], [0, 0, 0], 1);
      });

      const resize = () => {
        const { width, height } = stage.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = width < 600 ? 22 : 17;
        camera.position.y = width < 600 ? 0.8 : 1.4;
        camera.updateProjectionMatrix();
      };
      const onMouseMove = (event) => {
        const bounds = stage.getBoundingClientRect();
        mouse.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        mouse.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
        stage.style.setProperty("--hero-parallax-x", `${mouse.x * 6}px`);
        stage.style.setProperty("--hero-parallax-y", `${mouse.y * 4}px`);
      };
      const onVisibilityChange = () => { isDocumentVisible = !document.hidden; };
      const clock = new THREE.Clock();
      const render = () => {
        frameId = requestAnimationFrame(render);
        if (!isVisible || !isDocumentVisible) return;
        const time = clock.getElapsedTime();
        word.position.y = Math.sin(time * 0.65) * 0.14;
        word.rotation.y += (mouse.x * 0.13 - word.rotation.y) * 0.025;
        word.rotation.x += (-0.11 + mouse.y * -0.035 - word.rotation.x) * 0.025;
        letterMeshes.forEach((mesh, index) => { mesh.position.y = Math.sin(time * 0.9 + index * 0.56) * 0.08; });
        accents.rotation.y = Math.sin(time * 0.34) * 0.07;
        accents.position.y = Math.sin(time * 0.75) * 0.11;
        renderer.render(scene, camera);
      };

      observer = new IntersectionObserver(([entry]) => { isVisible = entry.isIntersecting; }, { threshold: 0.05 });
      observer.observe(stage);
      window.addEventListener("resize", resize);
      window.addEventListener("mousemove", onMouseMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);
      resize();
      render();

      return () => {
        cancelAnimationFrame(frameId);
        observer?.disconnect();
        window.removeEventListener("resize", resize);
        window.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        scene.traverse((object) => {
          object.geometry?.dispose?.();
          if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
          else object.material?.dispose?.();
        });
        renderer?.dispose();
        renderer?.domElement.remove();
      };
    } catch (error) {
      console.warn("3D hero fallback enabled", error?.message);
      setWebglReady(false);
      return undefined;
    }
  }, []);

  return (
    <div className={`hero-3d-stage ${webglReady ? "" : "hero-3d-stage--fallback"}`} ref={stageRef} aria-label="Animated three-dimensional Gyanexia learning scene">
      <div className="hero-3d-fallback" aria-hidden={webglReady}>GYANEXIA</div>
      <img className="hero-3d-student" src={heroStudent} alt="A Gyanexia student ready to learn" loading="lazy" />
    </div>
  );
};

export default Hero3D;
