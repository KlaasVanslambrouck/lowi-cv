import { AdditiveBlending, BackSide, Mesh, MeshBasicMaterial, type Object3D } from "three";

// Gloed als contour: een tweede mesh met BackSide, in clipruimte iets opgeblazen
// langs de normalen (inverted hull). De figuur of het voorwerp zelf blijft altijd
// zichtbaar in zijn eigen kleur; enkel de rand eromheen licht warm-goud op.
// De dikte staat in schermpixels, dus onafhankelijk van schaal en afstand.

export interface Gloedmateriaal {
  mat: MeshBasicMaterial;
  uniformen: { uDikte: { value: number }; uAspect: { value: number } };
}

export function maakGloedmateriaal(): Gloedmateriaal {
  const uniformen = { uDikte: { value: 0.01 }, uAspect: { value: 1.78 } };
  const mat = new MeshBasicMaterial({
    color: 0xffc860,
    side: BackSide,
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDikte = uniformen.uDikte;
    shader.uniforms.uAspect = uniformen.uAspect;
    shader.vertexShader =
      "uniform float uDikte;\nuniform float uAspect;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec3 nView = normalize(normalMatrix * normal);
        vec2 nClip = (projectionMatrix * vec4(nView, 0.0)).xy;
        float nLen = length(nClip);
        if (nLen > 0.0001) {
          nClip /= nLen;
          gl_Position.xy += vec2(nClip.x / uAspect, nClip.y) * uDikte * gl_Position.w;
        }`,
      );
  };
  mat.customProgramCacheKey = () => "kerstspel-gloed";
  return { mat, uniformen };
}

// Voegt aan elke mesh onder `wortel` een onzichtbare contourmesh toe (kind van die
// mesh, dus hij beweegt mee). Geeft de nieuwe meshes terug. Meshes met
// userData.geenGloed (ogen, tikzones, ringen) krijgen er geen.
export function voegGloedToe(wortel: Object3D, mat: MeshBasicMaterial): Mesh[] {
  const bron: Mesh[] = [];
  wortel.traverse((o) => {
    const mesh = o as Mesh;
    if (mesh.isMesh && !mesh.userData.geenGloed && !mesh.userData.isGloed) bron.push(mesh);
  });
  return bron.map((mesh) => {
    const gloed = new Mesh(mesh.geometry, mat);
    gloed.userData.isGloed = true;
    gloed.raycast = () => undefined;
    gloed.renderOrder = 2;
    gloed.visible = false;
    mesh.add(gloed);
    return gloed;
  });
}

export function verwijderGloed(gloeden: Mesh[]) {
  for (const g of gloeden) g.removeFromParent();
}
