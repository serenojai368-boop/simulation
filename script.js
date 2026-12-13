import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// SCENE
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x65baff);
scene.fog = new THREE.FogExp2(0x9fc6dc, 0.006);

// CAMERA
const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 7, 19);
camera.lookAt(0, 2, 0);

// RENDERER
const renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById("scene"),
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// CAMERA CONTROLS
const controls = new OrbitControls(camera, renderer.domElement);

controls.target.set(0, 2, 0);
controls.enableDamping = true;
controls.enableRotate = true;
controls.rotateSpeed = 0.8;
controls.minPolarAngle = 0.1;
controls.maxPolarAngle = Math.PI - 0.1;
controls.minDistance = 8;
controls.maxDistance = 60;
controls.update();

// LIGHTS
const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 2);

sunLight.position.set(-5, 12, 8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);

sunLight.shadow.camera.left = -30;
sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 30;
sunLight.shadow.camera.bottom = -30;

scene.add(sunLight);

// SKY
const skyUniforms = {
    uDayMix: { value: 1 },
    uSunsetMix: { value: 0 },
    uSunDirection: {
        value: new THREE.Vector3(-0.4, 0.7, -0.5).normalize()
    }
};

const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,

    vertexShader: `
        varying vec3 vWorldPosition;

        void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;

            gl_Position = projectionMatrix *
                modelViewMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform float uDayMix;
        uniform float uSunsetMix;
        uniform vec3 uSunDirection;

        varying vec3 vWorldPosition;

        void main() {
            vec3 direction = normalize(vWorldPosition);

            float heightMix = smoothstep(-0.12, 0.72, direction.y);

            vec3 nightZenith = vec3(0.018, 0.055, 0.16);
            vec3 nightHorizon = vec3(0.10, 0.16, 0.28);

            vec3 dayZenith = vec3(0.05, 0.42, 0.78);
            vec3 dayHorizon = vec3(0.72, 0.86, 0.95);

            vec3 nightSky = mix(nightHorizon, nightZenith, heightMix);
            vec3 daySky = mix(dayHorizon, dayZenith, heightMix);

            vec3 sunsetZenith = vec3(0.22, 0.20, 0.48);
            vec3 sunsetHorizon = vec3(1.0, 0.48, 0.28);

            vec3 sunsetSky = mix(
                sunsetHorizon,
                sunsetZenith,
                heightMix
            );

            vec3 sky = mix(nightSky, daySky, uDayMix);
            sky = mix(sky, sunsetSky, uSunsetMix);

            float sunGlow = pow(
                max(dot(direction, uSunDirection), 0.0),
                96.0
            );

            sky += vec3(1.0, 0.72, 0.38) *
                sunGlow * uDayMix;

            gl_FragColor = vec4(sky, 1.0);
        }
    `
});

const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 15),
    skyMaterial
);

scene.add(skyDome);

// MATERIAL HELPER
function material(color, roughness = 0.8) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness
    });
}

// OBJECT HELPER
function box(w, h, d, color, x, y, z) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material(color)
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);

    return mesh;
}

// GROUND
box(300, 0.3, 180, 0x4b9850, 0, -0.35, -20);

// SIDEWALKS AND CURBS
box(300, 0.22, 1.15, 0xb5b1a7, 0, 0.02, 0.72);
box(300, 0.22, 1.15, 0xb5b1a7, 0, 0.02, 7.28);

box(300, 0.06, 0.12, 0xdedbd2, 0, 0.16, 1.22);
box(300, 0.06, 0.12, 0xdedbd2, 0, 0.16, 6.78);

// HOUSE
function createHouse(x, z) {
    const house = new THREE.Group();

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0xe9e1d2,
        roughness: 0.72
    });

    const darkWallMaterial = new THREE.MeshStandardMaterial({
        color: 0xb8b0a1,
        roughness: 0.78
    });

    const roofMaterial = new THREE.MeshStandardMaterial({
        color: 0x454a50,
        roughness: 0.58,
        metalness: 0.12
    });

    const woodMaterial = new THREE.MeshStandardMaterial({
        color: 0x70482d,
        roughness: 0.72
    });

    const windowMaterial = new THREE.MeshStandardMaterial({
        color: 0x77b4d7,
        roughness: 0.18,
        metalness: 0.18,
        emissive: 0xffc86b,
        emissiveIntensity: 0.18
    });

    const foundation = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.35, 5.8),
        new THREE.MeshStandardMaterial({
            color: 0x77756f,
            roughness: 0.8
        })
    );

    foundation.position.set(0, 0.175, 0);
    foundation.receiveShadow = true;
    house.add(foundation);

    const mainBody = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 3.2, 5),
        wallMaterial
    );

    mainBody.position.set(0, 1.95, 0);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    house.add(mainBody);

    const upperWing = new THREE.Mesh(
        new THREE.BoxGeometry(3.7, 2.3, 4.2),
        darkWallMaterial
    );

    upperWing.position.set(-1.15, 4.35, -0.2);
    upperWing.castShadow = true;
    house.add(upperWing);

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 0.22, 5.8),
        roofMaterial
    );

    roof.position.set(0, 3.65, 0);
    roof.rotation.z = -0.03;
    roof.castShadow = true;
    house.add(roof);

    const upperRoof = new THREE.Mesh(
        new THREE.BoxGeometry(4.35, 0.2, 4.8),
        roofMaterial
    );

    upperRoof.position.set(-1.15, 5.62, -0.2);
    upperRoof.castShadow = true;
    house.add(upperRoof);

    const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 2.35, 0.12),
        woodMaterial
    );

    door.position.set(1.55, 1.525, 2.56);
    house.add(door);

    const doorHandle = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 8),
        new THREE.MeshStandardMaterial({
            color: 0xd9bd73,
            metalness: 0.8,
            roughness: 0.25
        })
    );

    doorHandle.position.set(1.15, 1.55, 2.66);
    house.add(doorHandle);

    const windowPositions = [
        [-2.2, 2.15, 2.56, 1.55, 1.35],
        [1.55, 4.35, 2.06, 1.45, 1.05],
        [-1.15, 4.35, -2.31, 1.45, 1.05]
    ];

    windowPositions.forEach(([wx, wy, wz, ww, wh]) => {
        const frame = new THREE.Mesh(
            new THREE.BoxGeometry(ww + 0.16, wh + 0.16, 0.12),
            roofMaterial
        );

        frame.position.set(wx, wy, wz);
        house.add(frame);

        const glass = new THREE.Mesh(
            new THREE.BoxGeometry(ww, wh, 0.14),
            windowMaterial
        );

        glass.name = "nightWindow";
        glass.position.set(wx, wy, wz + 0.06);
        house.add(glass);
    });

    for (const wx of [-2.2, -0.65, 1.55]) {
        const porchColumn = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 2.8, 10),
            roofMaterial
        );

        porchColumn.position.set(wx, 1.75, 3);
        house.add(porchColumn);
    }

    const garage = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 1.9, 0.12),
        new THREE.MeshStandardMaterial({
            color: 0x9da3a4,
            roughness: 0.68
        })
    );

    garage.position.set(-1.95, 1.15, 2.56);
    house.add(garage);

    house.position.set(x, 0, z);
    scene.add(house);

    return house;
}

// MOUNTAINS
function createMountain(x, z, scale = 1) {
    const mountain = new THREE.Group();

    const radialSegments = 10;
    const verticalSegments = 7;

    const positions = [];
    const colors = [];
    const indices = [];

    const height = 18 * scale;
    const radius = 11.5 * scale;

    for (let row = 0; row <= verticalSegments; row++) {
        const t = row / verticalSegments;
        const currentRadius = radius * (1 - t);

        for (let column = 0; column <= radialSegments; column++) {
            const angle = (column / radialSegments) * Math.PI * 2;

            const unevenness = 0.82 + Math.random() * 0.28;
            const ridge = Math.pow(
                Math.cos(angle * 2.0 + 0.4),
                2
            ) * 0.12;

            const y = height * t * unevenness -
                ridge * height * t;

            const px = Math.cos(angle) * currentRadius *
                (0.92 + Math.random() * 0.16);

            const pz = Math.sin(angle) * currentRadius *
                (0.82 + Math.random() * 0.22);

            positions.push(px, y, pz);

            let color;

            if (t > 0.78) {
                color = new THREE.Color(0xa7aaa0);
            } else if (t > 0.58) {
                color = new THREE.Color(0x65705a);
            } else if ((column + row) % 4 === 0) {
                color = new THREE.Color(0x3d7438);
            } else {
                color = new THREE.Color(0x4f8545);
            }

            colors.push(color.r, color.g, color.b);
        }
    }

    for (let row = 0; row < verticalSegments; row++) {
        for (let column = 0; column < radialSegments; column++) {
            const a = row * (radialSegments + 1) + column;
            const b = a + radialSegments + 1;

            indices.push(
                a, b, a + 1,
                b, b + 1, a + 1
            );
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const terrainMaterial = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        flatShading: true
    });

    const mountainMesh = new THREE.Mesh(
        geometry,
        terrainMaterial
    );

    mountainMesh.position.y = 0;
    mountainMesh.castShadow = true;
    mountainMesh.receiveShadow = true;

    mountain.add(mountainMesh);

    mountain.position.set(x, 0, z);
    scene.add(mountain);

    return mountain;
}

// CREATE HOUSE AND MOUNTAINS
createHouse(0, -3);

createMountain(-14, -26, 1.15);
createMountain(14, -26, 1.15);
createMountain(-27, -34, 0.82);
createMountain(27, -34, 0.82);
createMountain(0, -36, 0.72);

// TREES
const trees = [];

function createTree(x, z) {
    const tree = new THREE.Group();

    const trunkMaterial = new THREE.MeshStandardMaterial({
        color: 0x62402b,
        roughness: 1
    });

    const leafMaterials = [
        new THREE.MeshStandardMaterial({
            color: 0x2d7438,
            roughness: 0.9
        }),
        new THREE.MeshStandardMaterial({
            color: 0x3d8940,
            roughness: 0.9
        }),
        new THREE.MeshStandardMaterial({
            color: 0x558f43,
            roughness: 0.9
        })
    ];

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.24, 2.1, 9),
        trunkMaterial
    );

    trunk.position.y = 1.05;
    trunk.castShadow = true;
    tree.add(trunk);

    for (let branchIndex = 0; branchIndex < 5; branchIndex++) {
        const angle = branchIndex * 1.25 + 0.4;

        const branch = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.09, 1.25, 7),
            trunkMaterial
        );

        branch.position.set(
            Math.cos(angle) * 0.34,
            1.55 + branchIndex * 0.12,
            Math.sin(angle) * 0.34
        );

        branch.rotation.z = Math.cos(angle) * 0.55;
        branch.rotation.x = Math.sin(angle) * 0.55;
        branch.castShadow = true;

        tree.add(branch);
    }

    const clusters = [
        [0, 2.35, 0, 1.05],
        [-0.65, 2.05, 0.18, 0.82],
        [0.62, 2.12, 0.1, 0.88],
        [0.05, 2.65, -0.5, 0.72],
        [0.2, 1.95, -0.65, 0.7]
    ];

    clusters.forEach(([lx, ly, lz, size], index) => {
        const leaves = new THREE.Mesh(
            new THREE.IcosahedronGeometry(size, 1),
            leafMaterials[index % leafMaterials.length]
        );

        leaves.position.set(lx, ly, lz);
        leaves.scale.set(1.05, 0.82, 1);
        leaves.castShadow = true;
        leaves.receiveShadow = true;

        tree.add(leaves);
    });

    tree.position.set(x, 0, z);
    tree.userData.windPhase = Math.random() * Math.PI * 2;

    trees.push(tree);
    scene.add(tree);
}

for (let x = -22; x <= 22; x += 4) {
    if (x < -5 || x > 5) {
        createTree(x, -1.5);
    }
}

// ROAD
box(300, 0.15, 5, 0x20242a, 0, 0.05, 4);

// ROAD EDGES
box(300, 0.1, 0.15, 0xffffff, 0, 0.16, 1.65);
box(300, 0.1, 0.15, 0xffffff, 0, 0.16, 6.35);

// ROAD LINES
const roadLines = [];

for (let i = 0; i < 18; i++) {
    const line = box(
        2, 0.04, 0.12,
        0xffffff,
        -20 + i * 3,
        0.16,
        4
    );

    roadLines.push(line);
}

// CAR
const car = new THREE.Group();
scene.add(car);

// CAR BODY
const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.7, 0.72, 1.55),
    new THREE.MeshStandardMaterial({
        color: 0xe63946,
        roughness: 0.24,
        metalness: 0.32
    })
);

body.position.y = 0.85;
body.castShadow = true;
car.add(body);

// CAR TOP
const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.72, 1.34),
    new THREE.MeshStandardMaterial({
        color: 0xc83a44,
        roughness: 0.26,
        metalness: 0.28
    })
);

top.position.set(-0.2, 1.55, 0);
car.add(top);

// WINDSHIELD
const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.6, 1.15),
    material(0x263b55)
);

windshield.position.set(0.73, 1.55, 0);
car.add(windshield);

// WHEELS
const wheels = [];

for (let x of [-1.1, 1.1]) {
    for (let z of [-0.8, 0.8]) {
        const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.42, 0.22, 24),
            new THREE.MeshStandardMaterial({
                color: 0x141414,
                roughness: 0.78,
                metalness: 0.05
            })
        );

        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.45, z);

        car.add(wheel);
        wheels.push(wheel);
    }
}

// HEADLIGHTS
for (let z of [-0.48, 0.48]) {
    const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.22, 0.25),
        material(0xfff2a6)
    );

    light.position.set(1.78, 0.95, z);
    car.add(light);
}

// TAILLIGHTS
for (let z of [-0.48, 0.48]) {
    const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.22, 0.25),
        material(0xff2020)
    );

    light.position.set(-1.78, 0.95, z);
    car.add(light);
}

car.position.set(-15, 0, 4);

// SUN
const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 32, 32),
    new THREE.MeshBasicMaterial({
        color: 0xfff2a0
    })
);

sun.position.set(-9, 18, -7);
scene.add(sun);

const sunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 24, 24),
    new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
    })
);

sun.add(sunGlow);

// MOON
const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 32, 32),
    new THREE.MeshStandardMaterial({
        color: 0xdfe8f5,
        emissive: 0xcbdcff,
        emissiveIntensity: 0.45,
        roughness: 0.78
    })
);

moon.position.set(9, 18, -7);
scene.add(moon);

// MOON CRATERS
for (let i = 0; i < 7; i++) {
    const crater = new THREE.Mesh(
        new THREE.SphereGeometry(
            0.12 + (i % 3) * 0.05,
            10,
            8
        ),
        new THREE.MeshStandardMaterial({
            color: 0xaab3bf,
            roughness: 1,
            emissive: 0x71839c,
            emissiveIntensity: 0.12
        })
    );

    const angle = i * 1.71;

    crater.position.set(
        Math.cos(angle) * 0.65,
        Math.sin(angle) * 0.55,
        0.82
    );

    moon.add(crater);
}

// Thousands of stars fill the whole sky and softly twinkle after sunset.
const starPositions = [];
const starSizes = [];
const starPhases = [];
const starBrightness = [];

for (let i = 0; i < 3200; i++) {
    const height = Math.random();
    const angle = Math.random() * Math.PI * 2;
    const horizontalRadius = Math.sqrt(1 - height * height);
    const radius = 390 + Math.random() * 20;

    starPositions.push(
        Math.cos(angle) * horizontalRadius * radius,
        height * radius + 3,
        Math.sin(angle) * horizontalRadius * radius
    );
    starSizes.push(1.0 + Math.pow(Math.random(), 2) * 4.5);
    starPhases.push(Math.random() * Math.PI * 2);
    starBrightness.push(0.55 + Math.random() * 0.45);
}

const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(starPositions, 3)
);
starGeometry.setAttribute(
    "aSize",
    new THREE.Float32BufferAttribute(starSizes, 1)
);
starGeometry.setAttribute(
    "aPhase",
    new THREE.Float32BufferAttribute(starPhases, 1)
);
starGeometry.setAttribute(
    "aBrightness",
    new THREE.Float32BufferAttribute(starBrightness, 1)
);

const starMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
        uOpacity: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute float aBrightness;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vBrightness;
        void main() {
            vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * viewPosition;
            gl_PointSize = clamp(
                aSize * uPixelRatio * (320.0 / max(-viewPosition.z, 80.0)),
                1.0,
                9.0
            );
            vBrightness = aBrightness * (0.78 + 0.22 * sin(uTime * 0.9 + aPhase));
        }
    `,
    fragmentShader: `
        uniform float uOpacity;
        varying float vBrightness;
        void main() {
            float distanceFromCenter = distance(gl_PointCoord, vec2(0.5));
            float glow = 1.0 - smoothstep(0.08, 0.5, distanceFromCenter);
            gl_FragColor = vec4(vec3(0.78, 0.86, 1.0) * vBrightness, glow * uOpacity);
        }
    `
});

const starField = new THREE.Points(starGeometry, starMaterial);
starField.frustumCulled = false;
scene.add(starField);

// CLOUDS
const clouds = [];

function createCloud(x, y, z) {
    const cloud = new THREE.Group();

    const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0xf7f8f2,
        roughness: 1,
        transparent: true,
        opacity: 0.82,
        depthWrite: false
    });

    for (let i = 0; i < 7; i++) {
        const part = new THREE.Mesh(
            new THREE.IcosahedronGeometry(
                0.75 + (i % 3) * 0.14,
                1
            ),
            cloudMaterial
        );

        part.position.set(
            (i - 3) * 0.75,
            Math.sin(i * 1.7) * 0.18,
            Math.cos(i * 1.3) * 0.18
        );

        part.scale.set(1.25, 0.62, 0.75);
        cloud.add(part);
    }

    cloud.position.set(x, y, z);
    scene.add(cloud);
    clouds.push(cloud);
}

createCloud(-10, 16, -5);
createCloud(1, 18, -6);
createCloud(13, 15, -5);

// SIMULATION VARIABLES
let running = true;
let progress = 0;
let carSpeed = 0.12;
let carDirection = 1;

// DAY AND NIGHT
function updateEnvironment() {
    const cycle = (Math.sin(progress) + 1) / 2;

    const dayMix = THREE.MathUtils.smoothstep(
        cycle, 0.12, 0.55
    );
    const night = 1 - dayMix;

    const sunsetMix =
        THREE.MathUtils.smoothstep(cycle, 0.27, 0.43) *
        (1 - THREE.MathUtils.smoothstep(cycle, 0.58, 0.72));

    skyUniforms.uDayMix.value = dayMix;
    skyUniforms.uSunsetMix.value = Math.max(sunsetMix, 0);

    ambientLight.intensity = 0.38 + dayMix * 0.88;
    sunLight.intensity = 0.12 + dayMix * 1.9;

    sunLight.color.set(
        dayMix < 0.45 ? 0xff9d62 : 0xfff1cf
    );

    const sunHeight = Math.sin(progress);
    const sunSide = Math.cos(progress);

    sun.position.set(
        sunSide * 18,
        12 + Math.max(sunHeight, -0.15) * 15,
        -18
    );

    moon.position.set(
        -sunSide * 18,
        12 + Math.max(-sunHeight, -0.15) * 15,
        -18
    );

    sun.visible = sunHeight > -0.12;
    moon.visible = sunHeight < 0.18;

    sun.scale.setScalar(1 + sunsetMix * 0.12);

    skyUniforms.uSunDirection.value.set(
        sunSide,
        Math.max(sunHeight, -0.1),
        -0.72
    ).normalize();

    const starVisibility = Math.max(night, sunsetMix);
    starMaterial.uniforms.uOpacity.value =
        THREE.MathUtils.smoothstep(starVisibility, 0.06, 0.52);
    starField.visible = starVisibility > 0.04;

    scene.traverse(object => {
        if (
            object.name === "nightWindow" &&
            object.material
        ) {
            object.material.emissiveIntensity =
                0.18 + night * 1.35;
        }
    });

    scene.fog.color.set(
        dayMix > 0.5
            ? 0x9fc6dc
            : (night > 0.5 ? 0x1a2741 : 0xd98a73)
    );

    let status = "DAY TIME";

    if (sunsetMix > 0.32) {
        status = "SUNSET";
    }

    if (night > 0.52) {
        status = "NIGHT TIME";
    }

    document.getElementById("status").innerText = status;
}

// BUTTON FUNCTIONS
window.startSimulation = function() {
    running = true;
};

window.pauseSimulation = function() {
    running = false;
};

window.setDay = function() {
    progress = Math.PI / 2;
    updateEnvironment();
};

window.setNight = function() {
    progress = -Math.PI / 2;
    updateEnvironment();
};

// ANIMATION LOOP
function animate() {
    requestAnimationFrame(animate);

    starMaterial.uniforms.uTime.value = performance.now() / 1000;
    controls.update();

    if (running) {

        // MOVE CAR
        const direction = carDirection;
        car.position.x += carSpeed * direction;

        // ROTATE WHEELS
        wheels.forEach(wheel => {
            wheel.rotation.z -= 0.12 * direction;
        });

        if (car.position.x > 20) {
            car.position.x = 20;
            carDirection = -1;
            car.rotation.y = Math.PI;
        } else if (car.position.x < -20) {
            car.position.x = -20;
            carDirection = 1;
            car.rotation.y = 0;
        }

        // MOVE CLOUDS
        clouds.forEach(cloud => {
            cloud.position.x += 0.015;

            if (cloud.position.x > 25) {
                cloud.position.x = -25;
            }
        });

        // DAY AND NIGHT CYCLE
        progress += 0.003;
        updateEnvironment();
    }

    renderer.render(scene, camera);
}

animate();

// RESPONSIVE SCREEN
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    starMaterial.uniforms.uPixelRatio.value =
        Math.min(window.devicePixelRatio, 2);
});