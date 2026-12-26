/* Original Blender assets, cached once and reused for every run. */
window.DownhillAssets = (() => {
  const scenes = new Map();
  let pending;
  async function load() {
    if (pending) return pending;
    pending = (async () => {
      const { GLTFLoader } = await import('../skatepark/kaj/vendor/GLTFLoader.js');
      const loader = new GLTFLoader();
      const files = { rider: 'art/forest.glb' };
      await Promise.all(Object.entries(files).map(async ([name, url]) => {
        const gltf = await loader.loadAsync(url + '?v=forest-1');
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse(node => {
          if (!node.isMesh) return;
          node.castShadow = node.receiveShadow = true;
          node.geometry.userData.downhillShared = true;
          for (const m of [].concat(node.material)) m.userData.downhillShared = true;
        });
        scenes.set(name, gltf.scene);
      }));
    })().catch(error => { pending = null; throw error; });
    return pending;
  }
  return { load, get: name => scenes.get(name) };
})();
