// Seaside Speedway is a coastal circuit with a long western straight and a technical infield.
const SeasideSpeedway = (() => {
  const TRACK_WIDTH = 14;
  const TRACK_SAMPLES = 400;
  const TOTAL_LAPS = 3;
  const CHECKPOINT_COUNT = 24;
  const ITEM_BOX_T_OFFSETS = Array.from({ length: 18 }, (_, index) => (index + 0.5) / 18);
  const TERRAIN_CLEARANCE = 0.16;
  const TERRAIN_BLEND_DISTANCE = 62;
  const TRACK_CONTROL_POINTS = [
    [-250, 0, -38], [-250, 0, 10], [-248, 0, 60], [-240, 0, 105],
    [-222, 0, 145], [-192, 0, 168], [-150, 0, 180], [-108, 0, 177],
    [-75, 0, 158], [-61, 0, 128], [-69, 0, 99], [-92, 0, 82],
    [-105, 0, 54], [-96, 0, 26], [-72, 0, 8], [-40, 0, 7],
    [-13, 0, 21], [4, 0, 47], [10, 0, 78], [0, 0, 108],
    [20, 0, 137], [57, 0, 155], [100, 0, 154], [140, 0, 137],
    [169, 0, 109], [181, 0, 75], [179, 0, 41], [163, 0, 10],
    [141, 0, -13], [145, 0, -42], [171, 0, -66], [188, 0, -96],
    [177, 0, -123], [151, 0, -138], [126, 0, -126], [109, 0, -98],
    [88, 0, -72], [58, 0, -62], [30, 0, -72], [13, 0, -100],
    [-7, 0, -130], [-35, 0, -151], [-72, 0, -157], [-104, 0, -142],
    [-122, 0, -113], [-115, 0, -83], [-93, 0, -60], [-80, 0, -33],
    [-93, 0, -7], [-122, 0, 0], [-155, 0, -8], [-188, 0, -29],
    [-220, 0, -50], [-243, 0, -56],
  ].map(([x, , z]) => new THREE.Vector3(x, naturalTerrainHeight(x, z), z));

  const TRACK_CURVE = new THREE.CatmullRomCurve3(TRACK_CONTROL_POINTS, true, 'catmullrom', 0.5);
  const TRACK_WAYPOINTS = TRACK_CURVE.getPoints(TRACK_SAMPLES);
  let sandTexture = null;
  let grassTexture = null;
  let waterTexture = null;
  let circuitSignTexture = null;
  let sunsetSkyTexture = null;

  function naturalTerrainHeight(x, z) {
    const inlandFade = Math.max(0, Math.min(1, (250 - x) / 38));
    const fade = inlandFade * inlandFade * (3 - 2 * inlandFade);
    const rolling = 0.28 + 0.62 * Math.sin(x * 0.008 + 0.4) * Math.cos(z * 0.009)
      + 0.22 * Math.sin((x + z) * 0.013);
    return -0.42 + (rolling + 0.42) * fade;
  }

  function closestTrackSurface(x, z) {
    let nearestDistanceSq = Infinity;
    let nearestHeight = 0;
    let nearestTrackX = 0;
    let nearestTrackZ = 0;
    for (let i = 0; i < TRACK_WAYPOINTS.length - 1; i++) {
      const start = TRACK_WAYPOINTS[i];
      const end = TRACK_WAYPOINTS[i + 1];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const lengthSq = dx * dx + dz * dz;
      const amount = Math.max(0, Math.min(1,
        ((x - start.x) * dx + (z - start.z) * dz) / lengthSq
      ));
      const nearestX = start.x + dx * amount;
      const nearestZ = start.z + dz * amount;
      const distanceSq = (x - nearestX) ** 2 + (z - nearestZ) ** 2;
      if (distanceSq < nearestDistanceSq) {
        nearestDistanceSq = distanceSq;
        nearestHeight = start.y + (end.y - start.y) * amount;
        nearestTrackX = nearestX;
        nearestTrackZ = nearestZ;
      }
    }
    return {
      distance: Math.sqrt(nearestDistanceSq),
      height: nearestHeight,
      x: nearestTrackX,
      z: nearestTrackZ,
    };
  }

  function terrainHeightAt(x, z) {
    const naturalHeight = naturalTerrainHeight(x, z);
    const nearest = closestTrackSurface(x, z);
    const blendStart = TRACK_WIDTH / 2 + 0.5;
    const blend = Math.max(0, Math.min(1,
      (TERRAIN_BLEND_DISTANCE - nearest.distance) / (TERRAIN_BLEND_DISTANCE - blendStart)
    ));
    const smoothBlend = blend * blend * (3 - 2 * blend);
    return naturalHeight + (nearest.height - TERRAIN_CLEARANCE - naturalHeight) * smoothBlend;
  }

  function loadTexture(path, repeatX, repeatY) {
    const texture = new THREE.TextureLoader(getRaceLoadingManager()).load(path);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    return texture;
  }

  function getSunsetSkyTexture() {
    if (sunsetSkyTexture) return sunsetSkyTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    const skyGradient = context.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, '#302747');
    skyGradient.addColorStop(0.24, '#50406a');
    skyGradient.addColorStop(0.42, '#a34769');
    skyGradient.addColorStop(0.5, '#ff8052');
    skyGradient.addColorStop(0.58, '#db5362');
    skyGradient.addColorStop(0.78, '#69456e');
    skyGradient.addColorStop(1, '#342a4b');
    context.fillStyle = skyGradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    const sunsetGlow = context.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, canvas.width * 0.3
    );
    sunsetGlow.addColorStop(0, 'rgba(255, 167, 91, 0.94)');
    sunsetGlow.addColorStop(0.45, 'rgba(244, 91, 99, 0.48)');
    sunsetGlow.addColorStop(1, 'rgba(244, 91, 99, 0)');
    context.fillStyle = sunsetGlow;
    context.fillRect(0, 0, canvas.width, canvas.height);

    sunsetSkyTexture = new THREE.CanvasTexture(canvas);
    return sunsetSkyTexture;
  }

  function addSunsetSky(sceneObj) {
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(900, 48, 32),
      new THREE.MeshBasicMaterial({
        map: getSunsetSkyTexture(),
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
      })
    );
    skyDome.renderOrder = -1000;
    sceneObj.add(skyDome);

    const sunDisk = new THREE.Mesh(
      new THREE.SphereGeometry(19, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd18c, fog: false })
    );
    sunDisk.position.set(700, -1.2, 0);
    sceneObj.add(sunDisk);
  }

  function buildScene(sceneObj, settings, stadiumWalls, getScenes) {
    const sunsetHorizon = new THREE.Color(0xc87878);
    sceneObj.background = sunsetHorizon;
    sceneObj.fog = new THREE.Fog(sunsetHorizon, 220, 500);
    sceneObj.add(new THREE.AmbientLight(0xffc19b, 0.56));

    const sun = new THREE.DirectionalLight(0xffad74, 1.25);
    sun.position.set(700, 22, 0);
    sun.castShadow = settings.shadows;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 850;
    sun.shadow.camera.left = -400;
    sun.shadow.camera.right = 400;
    sun.shadow.camera.top = 400;
    sun.shadow.camera.bottom = -400;
    sun.shadow.bias = -0.001;
    sceneObj.add(sun);
    addSunsetSky(sceneObj);

    buildWater(sceneObj);
    buildTerrain(sceneObj, settings);
    buildBeach(sceneObj, settings);
    buildTrack(sceneObj, settings);
    const standFootprints = buildStands(sceneObj, settings, stadiumWalls);
    const signFootprints = buildTracksideSigns(sceneObj, settings, standFootprints);
    const billboards = buildMemeBillboards(
      sceneObj,
      settings,
      standFootprints,
      getScenes || (() => [sceneObj])
    );
    const floodlightFootprints = buildFloodlights(
      sceneObj,
      settings,
      standFootprints,
      signFootprints,
      billboards
    );
    scatterTrees(
      sceneObj,
      settings,
      standFootprints,
      [...billboards, ...floodlightFootprints]
    );
    return sceneObj;
  }

  function buildWater(sceneObj) {
    if (!waterTexture) waterTexture = loadTexture('./assets/textures/water.png', 130, 145);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1300, 1450),
      new THREE.MeshLambertMaterial({ map: waterTexture })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(920, -0.96, 0);
    sceneObj.add(water);
  }

  function buildTerrain(sceneObj, settings) {
    if (!grassTexture) grassTexture = loadTexture('./assets/textures/grass.png', 100, 92);
    const xSegments = 170;
    const zSegments = 170;
    const xMin = -760;
    const xMax = 260;
    const zMin = -680;
    const zMax = 680;
    const vertices = [];
    const uvs = [];
    const indices = [];

    for (let zi = 0; zi <= zSegments; zi++) {
      const z = zMin + (zMax - zMin) * zi / zSegments;
      for (let xi = 0; xi <= xSegments; xi++) {
        const x = xMin + (xMax - xMin) * xi / xSegments;
        vertices.push(x, terrainHeightAt(x, z), z);
        uvs.push((x - xMin) / (xMax - xMin), (z - zMin) / (zMax - zMin));
        if (xi < xSegments && zi < zSegments) {
          const base = zi * (xSegments + 1) + xi;
          indices.push(base, base + xSegments + 1, base + 1,
            base + 1, base + xSegments + 1, base + xSegments + 2);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const terrain = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ map: grassTexture, side: THREE.DoubleSide })
    );
    terrain.receiveShadow = settings.shadows;
    sceneObj.add(terrain);
  }

  function shorelineX(z) {
    return 313 + 13 * Math.sin(z * 0.012) + 5 * Math.sin(z * 0.031 + 1.2);
  }

  function buildBeach(sceneObj, settings) {
    if (!sandTexture) sandTexture = loadTexture('./assets/textures/sand.png', 24, 90);
    const segments = 136;
    const rows = 12;
    const zMin = -680;
    const zMax = 680;
    const vertices = [];
    const uvs = [];
    const indices = [];

    for (let zi = 0; zi <= segments; zi++) {
      const z = zMin + (zMax - zMin) * zi / segments;
      const shore = shorelineX(z);
      for (let xi = 0; xi <= rows; xi++) {
        const across = xi / rows;
        const x = 260 + across * (shore - 260);
        const dune = 0.035 * Math.sin(z * 0.08 + xi * 0.7) * Math.sin(across * Math.PI);
        const y = -0.42 - across * 0.23 + dune;
        vertices.push(x, y, z);
        uvs.push(across, zi / segments);
        if (xi < rows && zi < segments) {
          const base = zi * (rows + 1) + xi;
          indices.push(base, base + 1, base + rows + 1,
            base + 1, base + rows + 2, base + rows + 1);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const beach = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ map: sandTexture, side: THREE.DoubleSide })
    );
    beach.receiveShadow = settings.shadows;
    sceneObj.add(beach);
    addBeachFoam(sceneObj);
    addBeachUmbrellas(sceneObj, settings);
  }

  function addBeachFoam(sceneObj) {
    const segments = 160;
    const vertices = [];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
      const z = -680 + 1360 * i / segments;
      const shore = shorelineX(z);
      vertices.push(shore - 1.5, -0.635, z, shore + 1.5, -0.635, z);
      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const foam = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
      color: 0xcdf5f4,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    foam.renderOrder = 1;
    sceneObj.add(foam);
  }

  function addBeachUmbrellas(sceneObj, settings) {
    const poleMaterial = new THREE.MeshLambertMaterial({ color: 0x665848 });
    const canopyMaterials = [
      new THREE.MeshLambertMaterial({ color: 0xe85e50, side: THREE.DoubleSide }),
      new THREE.MeshLambertMaterial({ color: 0xf2c04d, side: THREE.DoubleSide }),
      new THREE.MeshLambertMaterial({ color: 0x267d91, side: THREE.DoubleSide }),
    ];
    for (let i = 0; i < 13; i++) {
      const z = -540 + i * 88;
      const x = shorelineX(z) - 25;
      const groundY = -0.42 - ((x - 260) / (shorelineX(z) - 260)) * 0.23;
      const umbrella = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.13, 2.7, 6),
        poleMaterial
      );
      pole.position.y = 1.35;
      umbrella.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        canopyMaterials[i % canopyMaterials.length]
      );
      canopy.position.y = 2.55;
      canopy.castShadow = settings.shadows;
      umbrella.add(canopy);
      umbrella.position.set(x, groundY, z);
      umbrella.rotation.y = i * 0.61;
      sceneObj.add(umbrella);
    }
  }

  function buildTrack(sceneObj, settings) {
    const count = TRACK_SAMPLES;
    const halfWidth = TRACK_WIDTH / 2;
    const vertices = [];
    const colors = [];
    const indices = [];

    for (let i = 0; i <= count; i++) {
      const point = TRACK_CURVE.getPoint(i / count);
      const tangent = TRACK_CURVE.getTangent(i / count).normalize();
      const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const left = point.clone().addScaledVector(perpendicular, -halfWidth);
      const right = point.clone().addScaledVector(perpendicular, halfWidth);
      vertices.push(left.x, point.y + 0.015, left.z, right.x, point.y + 0.015, right.z);
      const asphalt = i % 20 < 2 ? [0.23, 0.23, 0.25] : [0.17, 0.17, 0.19];
      colors.push(...asphalt, ...asphalt);
      if (i < count) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const road = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    );
    road.receiveShadow = settings.shadows;
    sceneObj.add(road);

    buildKerbs(sceneObj, settings, count, halfWidth);
    buildCenterLine(sceneObj);
    buildFinishLine(sceneObj);
    buildStartGantry(sceneObj, settings);
  }

  function buildKerbs(sceneObj, settings, count, halfWidth) {
    for (const side of [-1, 1]) {
      const vertices = [];
      const colors = [];
      const indices = [];
      const rings = [];
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const point = TRACK_CURVE.getPoint(t);
        const tangent = TRACK_CURVE.getTangent(t).normalize();
        const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
        rings.push({
          inner: point.clone().addScaledVector(perpendicular, side * halfWidth),
          outer: point.clone().addScaledVector(perpendicular, side * (halfWidth + 2.8)),
        });
      }
      for (let i = 0; i <= count; i++) {
        const { inner, outer } = rings[i % count];
        vertices.push(inner.x, inner.y + 0.035, inner.z, outer.x, outer.y + 0.035, outer.z);
        const color = Math.floor(i / 3) % 2 === 0 ? [1, 0.1, 0.1] : [1, 1, 1];
        colors.push(...color, ...color);
        if (i < count) {
          const base = i * 2;
          const next = base + 2;
          if (side === 1) indices.push(base, base + 1, next, base + 1, next + 1, next);
          else indices.push(next, base + 1, base, next, next + 1, base + 1);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const kerbs = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }));
      kerbs.renderOrder = 1;
      kerbs.receiveShadow = settings.shadows;
      sceneObj.add(kerbs);
    }
  }

  function buildCenterLine(sceneObj) {
    for (let i = 0; i < TRACK_SAMPLES; i += 4) {
      const start = TRACK_CURVE.getPoint(i / TRACK_SAMPLES);
      const end = TRACK_CURVE.getPoint((i + 2) / TRACK_SAMPLES);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([
        start.x, start.y + 0.045, start.z, end.x, end.y + 0.045, end.z,
      ], 3));
      sceneObj.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: 0xffdd00 })));
    }
  }

  function buildFinishLine(sceneObj) {
    const origin = TRACK_CURVE.getPoint(0);
    const tangent = TRACK_CURVE.getTangent(0).normalize();
    const forward = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
    const perpendicular = new THREE.Vector3(-forward.z, 0, forward.x);
    const slope = tangent.y / Math.hypot(tangent.x, tangent.z);
    const corners = [
      origin.clone().addScaledVector(perpendicular, -TRACK_WIDTH / 2).addScaledVector(forward, -2.25),
      origin.clone().addScaledVector(perpendicular, TRACK_WIDTH / 2).addScaledVector(forward, -2.25),
      origin.clone().addScaledVector(perpendicular, -TRACK_WIDTH / 2).addScaledVector(forward, 2.25),
      origin.clone().addScaledVector(perpendicular, TRACK_WIDTH / 2).addScaledVector(forward, 2.25),
    ];
    corners.forEach(corner => {
      corner.y = origin.y + corner.clone().sub(origin).dot(forward) * slope + 0.055;
    });

    const columns = 12;
    const rows = 4;
    const canvas = document.createElement('canvas');
    canvas.width = columns * 32;
    canvas.height = rows * 32;
    const context = canvas.getContext('2d');
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        context.fillStyle = (column + row) % 2 === 0 ? '#ffffff' : '#000000';
        context.fillRect(column * 32, row * 32, 32, 32);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(
      corners.flatMap(corner => [corner.x, corner.y, corner.z]), 3
    ));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geometry.setIndex([0, 1, 2, 1, 3, 2]);
    geometry.computeVertexNormals();
    const finish = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
      map: new THREE.CanvasTexture(canvas),
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }));
    finish.renderOrder = 2;
    sceneObj.add(finish);
  }

  function buildStartGantry(sceneObj, settings) {
    const point = TRACK_CURVE.getPoint(0);
    const tangent = TRACK_CURVE.getTangent(0).normalize();
    const gantry = new THREE.Group();
    gantry.position.copy(point);
    gantry.rotation.y = Math.atan2(tangent.x, tangent.z);

    const steel = new THREE.MeshLambertMaterial({ color: 0x263e48 });
    const signMaterial = new THREE.MeshLambertMaterial({ map: getCircuitSignTexture() });
    const span = TRACK_WIDTH / 2 + 5;
    for (const x of [-span, span]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 9.5, 8), steel);
      post.position.set(x, 4.75, 0);
      post.castShadow = settings.shadows;
      gantry.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 2, 1.2, 1.4), steel);
    beam.position.y = 9.2;
    beam.castShadow = settings.shadows;
    gantry.add(beam);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.35), signMaterial);
    sign.position.set(0, 7.6, 0.9);
    gantry.add(sign);
    sceneObj.add(gantry);
  }

  function getCircuitSignTexture() {
    if (circuitSignTexture) return circuitSignTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    const context = canvas.getContext('2d');
    context.fillStyle = '#145e73';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#f3c55b';
    context.fillRect(0, 0, canvas.width, 13);
    context.fillRect(0, canvas.height - 13, canvas.width, 13);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#f7f3e8';
    context.font = 'bold 66px ComicSans';
    context.fillText('SEASIDE SPEEDWAY', canvas.width / 2, 84);
    context.font = 'bold 26px ComicSans';
    context.fillStyle = '#f3c55b';
    context.fillText('COASTAL GRAND PRIX', canvas.width / 2, 148);
    circuitSignTexture = new THREE.CanvasTexture(canvas);
    circuitSignTexture.anisotropy = 4;
    return circuitSignTexture;
  }

  function refreshCanvasTexture(canvas, getScenes) {
    getScenes().forEach(scene => {
      scene.traverse(object => {
        if (!object.isMesh) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => {
          if (material?.map?.isCanvasTexture && material.map.image === canvas) {
            material.map.needsUpdate = true;
          }
        });
      });
    });
  }

  function drawOutlinedComicText(ctx, text, x, y, size, fill, outline, maxWidth) {
    ctx.font = `bold ${size}px ComicSans`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, size * 0.18);
    ctx.strokeStyle = outline;
    ctx.fillStyle = fill;
    if (maxWidth) {
      ctx.strokeText(text, x, y, maxWidth);
      ctx.fillText(text, x, y, maxWidth);
    } else {
      ctx.strokeText(text, x, y);
      ctx.fillText(text, x, y);
    }
  }

  function drawHotelMarioAd(ctx, width, height, getScenes) {
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#790b17');
    background.addColorStop(0.52, '#d92734');
    background.addColorStop(1, '#8e1220');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < width; x += 22) ctx.fillRect(x, 0, 2, height);
    ctx.strokeStyle = '#f2c65d';
    ctx.lineWidth = 8;
    ctx.strokeRect(7, 7, width - 14, height - 14);

    ctx.fillStyle = '#fff8e9';
    ctx.beginPath();
    ctx.moveTo(27, 105);
    ctx.lineTo(76, 72);
    ctx.lineTo(126, 105);
    ctx.lineTo(119, 111);
    ctx.lineTo(119, 222);
    ctx.lineTo(36, 222);
    ctx.lineTo(36, 111);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#214f79';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#248bc2';
    for (const x of [48, 83, 101]) {
      for (const y of [125, 159]) ctx.fillRect(x, y, 15, 20);
    }
    ctx.fillStyle = '#9b1d2b';
    ctx.fillRect(69, 183, 20, 39);
    ctx.fillStyle = '#f2c65d';
    ctx.font = 'bold 22px ComicSans';
    ctx.textAlign = 'center';
    ctx.fillText('H', 78, 101);

    drawOutlinedComicText(ctx, "HOTEL MARIO'S", 250, 47, 31, '#1689d0', '#ffffff', 238);
    drawOutlinedComicText(ctx, 'BED & BREAKFAST', 250, 83, 18, '#1689d0', '#ffffff', 250);
    drawOutlinedComicText(ctx, 'You know what they say', 250, 139, 17, '#1689d0', '#ffffff', 252);
    drawOutlinedComicText(ctx, 'All toasters toast toast', 250, 171, 18, '#1689d0', '#ffffff', 255);
    drawOutlinedComicText(ctx, 'EXCELLENT ROOMS • FREE TOAST', 250, 218, 13, '#1689d0', '#ffffff', 250);

    const image = new Image();
    trackRaceImageLoad(image, '../hub-assets/Mario-Toast.png');
    image.onload = () => {
      ctx.drawImage(image, 347, 126, 157, 113);
      refreshCanvasTexture(ctx.canvas, getScenes);
    };
    image.onerror = () => console.error('Unable to load Hotel Mario billboard image: ../hub-assets/Mario-Toast.png');
    image.src = '../hub-assets/Mario-Toast.png';
  }

  function drawPlum(ctx, x, y, radius) {
    const plum = ctx.createRadialGradient(
      x - radius * 0.35, y - radius * 0.4, radius * 0.08,
      x, y, radius
    );
    plum.addColorStop(0, '#d98ce2');
    plum.addColorStop(0.45, '#77367e');
    plum.addColorStop(1, '#35143e');
    ctx.fillStyle = plum;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.78, radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - radius * 0.3, y - radius * 0.4);
    ctx.quadraticCurveTo(x - radius * 0.52, y, x - radius * 0.28, y + radius * 0.48);
    ctx.stroke();
    ctx.fillStyle = '#547d39';
    ctx.beginPath();
    ctx.ellipse(x + radius * 0.28, y - radius * 0.88, radius * 0.42, radius * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMichaelRosenAd(ctx, width, height, getScenes) {
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#c6c9cd');
    background.addColorStop(0.5, '#777d84');
    background.addColorStop(1, '#d8dadd');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    for (let y = 16; y < height; y += 28) ctx.fillRect(0, y, width, 2);
    ctx.strokeStyle = '#f1f1f1';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, width - 14, height - 14);

    drawPlum(ctx, 28, 25, 9);
    drawPlum(ctx, 72, 21, 12);
    drawPlum(ctx, 123, 35, 8);
    drawPlum(ctx, 178, 24, 10);
    drawPlum(ctx, 44, 68, 11);
    drawPlum(ctx, 95, 81, 8);
    drawPlum(ctx, 168, 72, 12);
    drawOutlinedComicText(ctx, "MICHAEL ROSEN'S", 375, 43, 26, '#ffffff', '#111111', 268);
    drawOutlinedComicText(ctx, 'PLUM FARM', 375, 78, 26, '#ffffff', '#111111', 240);
    ctx.strokeStyle = '#41464b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(226, 105);
    ctx.lineTo(495, 105);
    ctx.stroke();
    drawOutlinedComicText(ctx, 'The noicest plums', 366, 141, 23, '#ffffff', '#111111', 255);
    drawOutlinedComicText(ctx, 'on the planet!', 366, 174, 24, '#ffffff', '#111111', 255);
    drawOutlinedComicText(ctx, 'FRESH FROM THE FARM', 365, 222, 13, '#ffffff', '#111111', 230);
    const image = new Image();
    trackRaceImageLoad(image, '../meme-claw-machine/memes/Michael-Rosen.png');
    image.onload = () => {
      ctx.drawImage(image, 14, 105, 186, 145);
      refreshCanvasTexture(ctx.canvas, getScenes);
    };
    image.onerror = () => console.error(
      'Unable to load Michael Rosen billboard image: ../meme-claw-machine/memes/Michael-Rosen.png'
    );
    image.src = '../meme-claw-machine/memes/Michael-Rosen.png';
  }

  function buildTracksideSigns(sceneObj, settings, standFootprints) {
    const signMaterial = new THREE.MeshLambertMaterial({
      map: getCircuitSignTexture(),
      side: THREE.DoubleSide,
    });
    const postMaterial = new THREE.MeshLambertMaterial({ color: 0x293d48 });
    const footprints = [];
    const candidates = [
      [0.14, 1], [0.24, -1], [0.34, 1], [0.45, -1],
      [0.57, 1], [0.68, -1], [0.79, 1], [0.91, -1],
    ];

    for (const [t, preferredSide] of candidates) {
      const point = TRACK_CURVE.getPoint(t);
      const tangent = TRACK_CURVE.getTangent(t).normalize();
      const angle = Math.atan2(tangent.x, tangent.z);
      let side = preferredSide;
      let signPosition = null;
      let clear = false;
      for (const sideOption of [preferredSide, -preferredSide]) {
        const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
        const position = point.clone().addScaledVector(perpendicular, sideOption * 14);
        const overlapsStand = standFootprints.some(stand => {
          const dx = position.x - stand.cx;
          const dz = position.z - stand.cz;
          const localX = dx * Math.cos(stand.angle) - dz * Math.sin(stand.angle);
          const localZ = dx * Math.sin(stand.angle) + dz * Math.cos(stand.angle);
          return Math.abs(localX) < stand.halfDepth + 4
            && Math.abs(localZ) < stand.halfLength + 4;
        });
        if (!overlapsStand) {
          side = sideOption;
          signPosition = position;
          clear = true;
          break;
        }
      }
      if (!clear) continue;

      const group = new THREE.Group();
      group.position.set(point.x, terrainHeightAt(point.x, point.z), point.z);
      group.rotation.y = angle;
      const signX = -side * 14;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.2), signMaterial);
      sign.position.set(signX, 3.2, 0);
      sign.rotation.y = side * Math.PI / 2;
      group.add(sign);
      for (const signZ of [-6.4, 6.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 3, 6), postMaterial);
        post.position.set(signX, 1.5, signZ);
        post.castShadow = settings.shadows;
        group.add(post);
      }
      sceneObj.add(group);
      footprints.push({ x: signPosition.x, z: signPosition.z, radius: 10 });
    }
    return footprints;
  }

  function buildFloodlights(sceneObj, settings, standFootprints, signFootprints, billboards) {
    const footprints = [];
    const mastMaterial = new THREE.MeshLambertMaterial({ color: 0x3f4b51 });
    const fixtureMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6c6 });
    const sectors = [0.05, 0.30, 0.55, 0.80];
    const tOffsets = [0, -0.035, 0.035, -0.07, 0.07, -0.1, 0.1];

    const overlapsStand = (x, z) => standFootprints.some(stand => {
      const dx = x - stand.cx;
      const dz = z - stand.cz;
      const localX = dx * Math.cos(stand.angle) - dz * Math.sin(stand.angle);
      const localZ = dx * Math.sin(stand.angle) + dz * Math.cos(stand.angle);
      return Math.abs(localX) < stand.halfDepth + 14
        && Math.abs(localZ) < stand.halfLength + 14;
    });

    for (let sectorIndex = 0; sectorIndex < sectors.length && footprints.length < 4; sectorIndex++) {
      for (const tOffset of tOffsets) {
        const t = (sectors[sectorIndex] + tOffset + 1) % 1;
        const point = TRACK_CURVE.getPoint(t);
        const tangent = TRACK_CURVE.getTangent(t).normalize();
        const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
        const preferredSide = sectorIndex % 2 === 0 ? -1 : 1;
        let placement = null;

        for (const side of [preferredSide, -preferredSide]) {
          const x = point.x + perpendicular.x * side * 60;
          const z = point.z + perpendicular.z * side * 60;
          if (x > shorelineX(z) - 55) continue;
          if (closestTrackSurface(x, z).distance < 42) continue;
          if (overlapsStand(x, z)) continue;
          if (signFootprints.some(sign => Math.hypot(x - sign.x, z - sign.z) < sign.radius + 8)) continue;
          if (billboards.some(board => Math.hypot(x - board.x, z - board.z) < board.radius + 10)) continue;
          if (footprints.some(light => Math.hypot(x - light.x, z - light.z) < 125)) continue;
          placement = { x, z };
          break;
        }
        if (!placement) continue;

        const groundY = terrainHeightAt(placement.x, placement.z);
        const target = closestTrackSurface(placement.x, placement.z);
        const tower = new THREE.Group();
        tower.position.set(placement.x, groundY, placement.z);

        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.62, 24, 8), mastMaterial);
        mast.position.y = 12;
        mast.castShadow = settings.shadows;
        mast.receiveShadow = settings.shadows;
        tower.add(mast);

        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.55, 0.8), mastMaterial);
        crossbar.position.y = 23.6;
        crossbar.castShadow = settings.shadows;
        tower.add(crossbar);

        for (const xOffset of [-2.2, 0, 2.2]) {
          const fixture = new THREE.Mesh(
            new THREE.BoxGeometry(1.55, 0.75, 1.05),
            fixtureMaterial
          );
          fixture.position.set(xOffset, 23.1, 0);
          tower.add(fixture);
        }
        sceneObj.add(tower);

        const floodlight = new THREE.SpotLight(0xffdfb8, 5.5, 110, Math.PI * 0.44, 0.6, 1.2);
        floodlight.position.set(placement.x, groundY + 23.1, placement.z);
        floodlight.target.position.set(target.x, target.height + 0.25, target.z);
        floodlight.castShadow = settings.shadows;
        floodlight.shadow.mapSize.set(512, 512);
        floodlight.shadow.camera.near = 1;
        floodlight.shadow.camera.far = 125;
        floodlight.shadow.bias = -0.001;
        sceneObj.add(floodlight, floodlight.target);

        footprints.push({ ...placement, radius: 14 });
        break;
      }
    }

    if (footprints.length < 4) {
      console.error(`Only ${footprints.length} of 4 requested track floodlights had clear placements`);
    }
    return footprints;
  }

  function buildMemeBillboards(sceneObj, settings, standFootprints, getScenes) {
    const placements = [
      { t: 0, side: 1, ad: 'pingas' },
      { t: 0.32, side: -1, ad: 'weegee' },
      { t: 0.465, side: 1, ad: 'longcat' },
      { t: 0.735, side: -1, ad: 'king' },
      {
        t: 0.56,
        side: 1,
        drawFn: drawHotelMarioAd,
        facingPosition: { x: 179.60, z: 56.35 },
      },
      {
        x: 61.61,
        z: -90.16,
        facingPosition: { x: 144.17, z: -137.85 },
        drawFn: drawMichaelRosenAd,
      },
    ];
    const placed = [];
    const isClearPlacement = (x, z) => {
      if (closestTrackSurface(x, z).distance < 26) return false;
      const overlapsStand = standFootprints.some(stand => {
        const dx = x - stand.cx;
        const dz = z - stand.cz;
        const localX = dx * Math.cos(stand.angle) - dz * Math.sin(stand.angle);
        const localZ = dx * Math.sin(stand.angle) + dz * Math.cos(stand.angle);
        return Math.abs(localX) < stand.halfDepth + 13
          && Math.abs(localZ) < stand.halfLength + 13;
      });
      return !overlapsStand && !placed.some(board => Math.hypot(x - board.x, z - board.z) < 24);
    };

    for (const {
      t,
      side: preferredSide,
      ad,
      drawFn,
      x: fixedX,
      z: fixedZ,
      faceTrack = false,
      facingPosition,
      yawOffset = 0,
      facingOffset = 0,
    } of placements) {
      let placement = null;

      if (Number.isFinite(fixedX) && Number.isFinite(fixedZ)) {
        if (isClearPlacement(fixedX, fixedZ)) {
          placement = {
            x: fixedX,
            y: terrainHeightAt(fixedX, fixedZ),
            z: fixedZ,
            side: preferredSide,
          };
        } else {
          console.error(`Skipped billboard placement at (${fixedX}, ${fixedZ}) due to a trackside obstruction`);
        }
      } else {
        const point = TRACK_CURVE.getPoint(t);
        const tangent = TRACK_CURVE.getTangent(t).normalize();
        const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
        for (const side of [preferredSide, -preferredSide]) {
          const x = point.x + perpendicular.x * side * 48;
          const z = point.z + perpendicular.z * side * 48;
          if (!isClearPlacement(x, z)) continue;
          placement = { x, y: terrainHeightAt(x, z), z, side };
          break;
        }
      }
      if (!placement) continue;

      const facingPoint = facingPosition || (faceTrack
        ? closestTrackSurface(placement.x, placement.z)
        : TRACK_CURVE.getPoint((t + facingOffset + 1) % 1));
      const rotY = Math.atan2(facingPoint.x - placement.x, facingPoint.z - placement.z) + yawOffset;
      if (drawFn) {
        ForestStadium.addCustomBillboard(
          sceneObj,
          { ...placement, rotY, drawFn, backlit: true },
          settings,
          getScenes
        );
      } else {
        ForestStadium.addAdBillboard(
          sceneObj,
          { ...placement, rotY, ad, backlit: true },
          settings,
          getScenes
        );
      }
      placed.push({ x: placement.x, z: placement.z, radius: 25 });
    }
    return placed;
  }

  function buildStands(sceneObj, settings, stadiumWalls) {
    const footprints = [];
    const seatColors = [0x145e73, 0xedae49, 0xd95d4f, 0xe9e3d3];
    const concrete = new THREE.MeshLambertMaterial({ color: 0x77828a });
    const darkSteel = new THREE.MeshLambertMaterial({ color: 0x293d48 });
    const trim = new THREE.MeshLambertMaterial({ color: 0xf3c55b });
    const roofMaterials = [
      new THREE.MeshLambertMaterial({ color: 0x14758a }),
      new THREE.MeshLambertMaterial({ color: 0xc65342 }),
      new THREE.MeshLambertMaterial({ color: 0xe4dfd0 }),
    ];
    const standCandidates = [
      [0.985, -1], [0.035, -1], [0.105, 1], [0.19, -1], [0.29, 1],
      [0.40, -1], [0.52, 1], [0.64, -1], [0.77, 1], [0.89, -1],
    ];
    const halfDepth = 10;
    const halfLength = 21;
    const trackClearance = 10;

    for (let standIndex = 0; standIndex < standCandidates.length; standIndex++) {
      const [t, preferredSide] = standCandidates[standIndex];
      const point = TRACK_CURVE.getPoint(t);
      const tangent = TRACK_CURVE.getTangent(t).normalize();
      const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const angle = Math.atan2(tangent.x, tangent.z);
      let placement = null;

      for (const side of [preferredSide, -preferredSide]) {
        const offset = TRACK_WIDTH / 2 + halfDepth + trackClearance;
        const centerX = point.x + perpendicular.x * side * offset;
        const centerZ = point.z + perpendicular.z * side * offset;
        const footprint = {
          cx: centerX,
          cz: centerZ,
          angle,
          side,
          halfDepth,
          halfLength,
        };
        if (isStandLocationClear(footprint, footprints)) {
          placement = footprint;
          break;
        }
      }
      if (!placement) continue;

      const baseY = terrainHeightAt(placement.cx, placement.cz);
      const group = new THREE.Group();
      group.position.set(placement.cx, baseY, placement.cz);
      group.rotation.y = placement.angle;
      const side = placement.side;
      const roofMaterial = roofMaterials[standIndex % roofMaterials.length];
      const addBox = (width, height, depth, x, y, z, material) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
        mesh.position.set(x, y, z);
        mesh.castShadow = settings.shadows;
        mesh.receiveShadow = settings.shadows;
        group.add(mesh);
      };

      addBox(16, 1.2, 38, 0, 0.6, 0, concrete);
      addBox(0.9, 5.2, 38, -side * 7.4, 3.5, 0, darkSteel);
      addBox(0.65, 1.0, 38, side * 7.6, 1.75, 0, trim);

      const seats = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.05, 0.9, 1.35),
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        54
      );
      seats.castShadow = settings.shadows;
      seats.receiveShadow = settings.shadows;
      const seatTransform = new THREE.Object3D();
      let seatIndex = 0;
      for (let row = 0; row < 3; row++) {
        const rowX = side * (4.8 - row * 4.7);
        const rowY = 1.2 + row * 1.55;
        addBox(4.3, 0.75, 36, rowX, rowY, 0, concrete);
        for (let seat = 0; seat < 18; seat++) {
          const colorIndex = (seat + Math.floor(seat / 4) + standIndex + row) % seatColors.length;
          seatTransform.position.set(rowX, rowY + 0.8, -17 + seat * 2);
          seatTransform.updateMatrix();
          seats.setMatrixAt(seatIndex, seatTransform.matrix);
          seats.setColorAt(seatIndex, new THREE.Color(seatColors[colorIndex]));
          seatIndex++;
        }
      }
      seats.instanceMatrix.needsUpdate = true;
      if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
      group.add(seats);

      for (const z of [-17, 17]) {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.48, 7.6, 8),
          darkSteel
        );
        pillar.position.set(-side * 6.3, 4.4, z);
        pillar.castShadow = settings.shadows;
        group.add(pillar);
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, 42), roofMaterial);
      canopy.position.set(-side * 1.4, 8.4, 0);
      canopy.rotation.z = side * 0.045;
      canopy.castShadow = settings.shadows;
      canopy.receiveShadow = settings.shadows;
      group.add(canopy);
      addBox(20, 0.35, 42, -side * 1.4, 7.85, 0, trim);

      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.6, 39),
        new THREE.MeshLambertMaterial({ color: standIndex % 2 ? 0x173b4b : 0x9b443a })
      );
      fascia.position.set(-side * 9.2, 7.7, 0);
      group.add(fascia);

      for (const z of [-14, 14]) {
        const floodlightPost = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.35, 15, 7),
          darkSteel
        );
        floodlightPost.position.set(-side * 9.4, 7.5, z);
        floodlightPost.castShadow = settings.shadows;
        group.add(floodlightPost);
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 1.2, 3.8),
          new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
        );
        lamp.position.set(-side * 9.4, 14.7, z);
        group.add(lamp);
      }

      sceneObj.add(group);
      footprints.push(placement);
      if (stadiumWalls) {
        stadiumWalls.push({
          cx: placement.cx,
          cz: placement.cz,
          halfW: halfDepth,
          halfD: halfLength,
          cosA: Math.cos(angle),
          // The collision transform uses the opposite yaw sign from THREE.Object3D.
          sinA: -Math.sin(angle),
        });
      }
    }
    return footprints;
  }

  function isStandLocationClear(candidate, placed) {
    if (candidate.cx < -735 || candidate.cx > 245 || Math.abs(candidate.cz) > 655) return false;
    const cosA = Math.cos(candidate.angle);
    const sinA = Math.sin(candidate.angle);

    for (const stand of placed) {
      const dx = candidate.cx - stand.cx;
      const dz = candidate.cz - stand.cz;
      const axes = [
        [cosA, -sinA],
        [sinA, cosA],
        [Math.cos(stand.angle), -Math.sin(stand.angle)],
        [Math.sin(stand.angle), Math.cos(stand.angle)],
      ];
      let separated = false;
      for (const [axisX, axisZ] of axes) {
        const centerDistance = Math.abs(dx * axisX + dz * axisZ);
        const candidateRadius = candidate.halfDepth * Math.abs(cosA * axisX - sinA * axisZ)
          + candidate.halfLength * Math.abs(sinA * axisX + cosA * axisZ);
        const standCos = Math.cos(stand.angle);
        const standSin = Math.sin(stand.angle);
        const standRadius = stand.halfDepth * Math.abs(standCos * axisX - standSin * axisZ)
          + stand.halfLength * Math.abs(standSin * axisX + standCos * axisZ);
        if (centerDistance > candidateRadius + standRadius + 3) {
          separated = true;
          break;
        }
      }
      if (!separated) return false;
    }

    for (let i = 0; i < TRACK_WAYPOINTS.length; i += 2) {
      const point = TRACK_WAYPOINTS[i];
      const dx = point.x - candidate.cx;
      const dz = point.z - candidate.cz;
      const localX = dx * cosA - dz * sinA;
      const localZ = dx * sinA + dz * cosA;
      if (Math.abs(localX) < candidate.halfDepth + TRACK_WIDTH / 2 + 1
        && Math.abs(localZ) < candidate.halfLength + 3) return false;
    }
    return true;
  }

  function addTreeInstances(sceneObj, settings, placements) {
    const trunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.35, 0.48, 3.1, 7),
      new THREE.MeshLambertMaterial({ color: 0x76502d }),
      placements.length
    );
    const foliage = [
      new THREE.InstancedMesh(
        new THREE.ConeGeometry(3, 4.1, 8),
        new THREE.MeshLambertMaterial({ color: 0x286333 }),
        placements.length
      ),
      new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.6, 3.8, 8),
        new THREE.MeshLambertMaterial({ color: 0x367a39 }),
        placements.length
      ),
      new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.2, 3.5, 8),
        new THREE.MeshLambertMaterial({ color: 0x286333 }),
        placements.length
      ),
    ];
    const transform = new THREE.Object3D();

    for (let i = 0; i < placements.length; i++) {
      const tree = placements[i];
      transform.rotation.set(0, tree.rotation, 0);
      transform.scale.setScalar(tree.scale);
      transform.position.set(tree.x, tree.y + 1.55 * tree.scale, tree.z);
      transform.updateMatrix();
      trunk.setMatrixAt(i, transform.matrix);

      for (let tier = 0; tier < foliage.length; tier++) {
        transform.position.y = tree.y + (3.1 + 1.3 + tier * 1.85) * tree.scale;
        transform.updateMatrix();
        foliage[tier].setMatrixAt(i, transform.matrix);
      }
    }

    for (const mesh of [trunk, ...foliage]) {
      mesh.castShadow = settings.shadows;
      mesh.receiveShadow = settings.shadows;
      mesh.instanceMatrix.needsUpdate = true;
      sceneObj.add(mesh);
    }
  }

  function scatterTrees(sceneObj, settings, standFootprints, billboardFootprints) {
    let seed = 0x5ea51de;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const placed = [];
    const treePlacements = [];
    const collidesWithStand = (x, z, radius) => standFootprints.some(stand => {
      const dx = x - stand.cx;
      const dz = z - stand.cz;
      const localX = dx * Math.cos(stand.angle) - dz * Math.sin(stand.angle);
      const localZ = dx * Math.sin(stand.angle) + dz * Math.cos(stand.angle);
      return Math.abs(localX) < stand.halfDepth + radius
        && Math.abs(localZ) < stand.halfLength + radius;
    });
    const collidesWithBillboard = (x, z, radius) => billboardFootprints.some(board =>
      Math.hypot(x - board.x, z - board.z) < board.radius + radius
    );

    for (let i = 0; i < 220; i++) {
      for (let attempt = 0; attempt < 120; attempt++) {
        const x = -520 + random() * 755;
        const z = -560 + random() * 1120;
        if (x > shorelineX(z) - 92) continue;
        if (closestTrackSurface(x, z).distance < 34) continue;
        if (collidesWithStand(x, z, 5)) continue;
        if (collidesWithBillboard(x, z, 7)) continue;
        if (placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 9)) continue;
        treePlacements.push({
          x,
          z,
          y: terrainHeightAt(x, z),
          scale: 0.95 + random() * 0.85,
          rotation: random() * Math.PI * 2,
        });
        placed.push([x, z]);
        break;
      }
    }
    addTreeInstances(sceneObj, settings, treePlacements);

    const shrubGeometry = new THREE.IcosahedronGeometry(1, 1);
    const shrubMaterials = [
      new THREE.MeshLambertMaterial({ color: 0x577746 }),
      new THREE.MeshLambertMaterial({ color: 0x738a4c }),
      new THREE.MeshLambertMaterial({ color: 0x44643f }),
    ];
    const shrubInstances = shrubMaterials.map(() => []);
    for (let i = 0; i < 110; i++) {
      for (let attempt = 0; attempt < 60; attempt++) {
        const x = -480 + random() * 700;
        const z = -550 + random() * 1100;
        if (x > shorelineX(z) - 84) continue;
        if (closestTrackSurface(x, z).distance < 17) continue;
        if (collidesWithStand(x, z, 3)) continue;
        if (collidesWithBillboard(x, z, 4)) continue;
        if (placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 4.5)) continue;
        for (let lobe = 0; lobe < 3; lobe++) {
          const scale = 0.8 + random() * 1.0;
          shrubInstances[(i + lobe) % shrubMaterials.length].push({
            x: x + (lobe - 1) * 0.85,
            y: terrainHeightAt(x, z) + scale * 0.45,
            z: z + random() * 0.7,
            scale,
          });
        }
        placed.push([x, z]);
        break;
      }
    }

    for (let materialIndex = 0; materialIndex < shrubInstances.length; materialIndex++) {
      const instances = shrubInstances[materialIndex];
      if (!instances.length) continue;
      const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMaterials[materialIndex], instances.length);
      const transform = new THREE.Object3D();
      for (let i = 0; i < instances.length; i++) {
        const shrub = instances[i];
        transform.position.set(shrub.x, shrub.y, shrub.z);
        transform.scale.set(shrub.scale, shrub.scale * 0.68, shrub.scale);
        transform.updateMatrix();
        shrubs.setMatrixAt(i, transform.matrix);
      }
      shrubs.castShadow = settings.shadows;
      shrubs.receiveShadow = settings.shadows;
      shrubs.instanceMatrix.needsUpdate = true;
      sceneObj.add(shrubs);
    }
  }

  function isOnTrack(position) {
    return closestTrackSurface(position.x, position.z).distance < TRACK_WIDTH / 2 + 3;
  }

  return {
    name: 'Seaside Speedway',
    curve: TRACK_CURVE,
    samples: TRACK_SAMPLES,
    width: TRACK_WIDTH,
    surfaceHeight: -0.42,
    getSurfaceHeightAt: position => terrainHeightAt(position.x, position.z),
    previewShots: [
      { t: 0.15, side: -32, back: 8, height: 18, lookAhead: 0.02, pan: 0.07 },
      { t: 0.48, side: 30, back: -7, height: 27, lookAhead: 0.02, travel: 0.035, pan: -0.02 },
      { t: 0.77, side: -24, back: 10, height: 16, lookAhead: 0.025, pan: -0.08 },
    ],
    waypoints: TRACK_WAYPOINTS,
    totalLaps: TOTAL_LAPS,
    checkpointCount: CHECKPOINT_COUNT,
    itemBoxOffsets: ITEM_BOX_T_OFFSETS,
    spriteTint: 0xffd5b5,
    buildScene,
    isOnTrack,
  };
})();