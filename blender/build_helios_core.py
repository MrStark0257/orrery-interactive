"""
Builds a custom sculpted hard-surface AAA sci-fi centerpiece in Blender 5.3:
  "Helios-9 Orbital Core — Mark II Sculpted"

Zero plain box blocks:
  - Custom lofted & twisted airfoil turbine vanes (3-station bmesh loft + brass leading edge)
  - Custom extruded curved yoke bearing housings with twin bearing races, heatsink ribs & bolts
  - Sculpted stealth delta-wing orbital relay craft (multi-station lofted hull, swept gull wings,
    glowing ion thruster ring, dish collar & needle mast)
  - Revolved aerospace polar turbine bells with 8 arched flying-buttress ribs & 3-prong crown emitters
  - Spherical machined junction node hubs at every geodesic armor lattice vertex
  - Sleek curved tapered floating vernier arc-fins framing the outer silhouette
  - Physically locked true-axis triple-gimbal CNC assembly (Mid hinges X, Inner hinges Y)

Saves:
  - D:/Gaming Site/blender/helios_core.blend
  - D:/Gaming Site/public/models/helios_core.glb
  - D:/Gaming Site/blender/helios_core_preview.png
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = r"D:\Gaming Site\blender"
GLB_PATH = r"D:\Gaming Site\public\models\helios_core.glb"
BLEND_PATH = os.path.join(OUT_DIR, "helios_core.blend")
PREVIEW_PATH = os.path.join(OUT_DIR, "helios_core_preview.png")

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)

# Clean scene safely
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
for mesh in list(bpy.data.meshes):
    if mesh.users == 0:
        bpy.data.meshes.remove(mesh)
for mat in list(bpy.data.materials):
    if mat.users == 0:
        bpy.data.materials.remove(mat)

scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

root_col = bpy.data.collections.new("Helios9_Core")
scene.collection.children.link(root_col)


def link_obj(obj, parent=None):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    root_col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def set_smooth(obj):
    if obj.type != 'MESH' or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
    obj.data.update()


def add_bevel(obj, width=0.008, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(30)
    return mod


def create_empty(name, parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.empty_display_size = 0.2
    return link_obj(emp, parent)


# ---------------------------------------------------------------------------
# PBR Materials (glTF 2.0 ready)
# ---------------------------------------------------------------------------
def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.35, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


mat_brass = make_pbr_mat("Mat_MachinedBrass", (0.86, 0.60, 0.22), metallic=0.95, roughness=0.21)
mat_gunmetal = make_pbr_mat("Mat_AnodizedGunmetal", (0.14, 0.19, 0.28), metallic=0.88, roughness=0.31)
mat_carbon = make_pbr_mat("Mat_CarbonArmor", (0.055, 0.078, 0.12), metallic=0.62, roughness=0.42)
mat_ceramic = make_pbr_mat("Mat_IceCeramic", (0.85, 0.90, 0.95), metallic=0.14, roughness=0.26)
mat_amber_glow = make_pbr_mat(
    "Mat_AmberConduit",
    (1.0, 0.84, 0.52),
    metallic=0.15,
    roughness=0.14,
    emission=(0.98, 0.65, 0.18),
    emission_strength=4.8,
)
mat_core_obsidian = make_pbr_mat(
    "Mat_CoreReactor",
    (0.025, 0.036, 0.062),
    metallic=0.8,
    roughness=0.2,
)


# ---------------------------------------------------------------------------
# Custom bmesh sculpting helpers (zero plain cubes!)
# ---------------------------------------------------------------------------
def build_revolved_profile(name, profile_rz, segments=96, mat=None, parent=None, closed=True):
    """Revolves a list of (r, z) points smoothly around the Z axis."""
    bm = bmesh.new()
    rings = []
    for i in range(segments):
        ang = (i / segments) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        rings.append([bm.verts.new((r * ca, r * sa, z)) for r, z in profile_rz])

    n = len(profile_rz)
    for i in range(segments):
        a = rings[i]
        b = rings[(i + 1) % segments]
        limit = n if closed else n - 1
        for j in range(limit):
            j2 = (j + 1) % n
            bm.faces.new((a[j], b[j], b[j2], a[j2]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return link_obj(obj, parent)


def build_curved_arc_fin(name, radius, arc_span, r_inner, r_outer, thickness_z, segments=20, mat=None, parent=None, taper_ends=True):
    """Creates a sleek curved, end-tapered aerodynamic arc segment along XY centered on +X."""
    bm = bmesh.new()
    rings = []
    for i in range(segments + 1):
        u = i / segments
        ang = (u - 0.5) * arc_span
        ca, sa = math.cos(ang), math.sin(ang)
        taper = math.sin(u * math.pi) ** 0.55 if taper_ends else 1.0
        ri = radius + r_inner * (0.25 + 0.75 * taper)
        ro = radius + r_outer * (0.25 + 0.75 * taper)
        hz = thickness_z * 0.5 * (0.3 + 0.7 * taper)
        c = min(hz * 0.35, abs(ro - ri) * 0.28)
        profile = [
            (ri + c, -hz),
            (ro - c, -hz),
            (ro, -hz + c),
            (ro, hz - c),
            (ro - c, hz),
            (ri + c, hz),
            (ri, hz - c),
            (ri, -hz + c),
        ]
        rings.append([bm.verts.new((r * ca, r * sa, z)) for r, z in profile])

    n = len(rings[0])
    for i in range(segments):
        a = rings[i]
        b = rings[i + 1]
        for j in range(n):
            j2 = (j + 1) % n
            bm.faces.new((a[j], b[j], b[j2], a[j2]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return link_obj(obj, parent)


def build_sculpted_collar_yoke(prefix, radius, radial_w, depth_z, angle, parent):
    """
    Replaces boxy cube collars with a sculpted curved armor saddle yoke,
    chamfered cheek ribs, cylindrical axle bearing race, and twin socket bolts.
    """
    grp = create_empty(f"{prefix}_Yoke", parent)
    grp.rotation_euler = (0.0, 0.0, angle)

    # Curved brass outer armor saddle hugging the ring contour
    build_curved_arc_fin(
        f"{prefix}_Saddle",
        radius=radius,
        arc_span=0.26,
        r_inner=-radial_w * 0.78,
        r_outer=radial_w * 0.85,
        thickness_z=depth_z * 1.44,
        segments=14,
        mat=mat_brass,
        parent=grp,
        taper_ends=True,
    )

    # Recessed carbon heatsink shroud ribs flanking the center bearing
    for off_a in (-0.075, 0.0, 0.075):
        rib = build_curved_arc_fin(
            f"{prefix}_Fin_{off_a:+.3f}",
            radius=radius,
            arc_span=0.032,
            r_inner=-radial_w * 0.9,
            r_outer=radial_w * 0.98,
            thickness_z=depth_z * 1.62,
            segments=4,
            mat=mat_carbon,
            parent=grp,
            taper_ends=False,
        )
        rib.rotation_euler = (0.0, 0.0, off_a)

    # Cylindrical axle bearing housing mounted radially on the yoke face
    bearing_profile = [
        (0.032, -radial_w * 0.96),
        (0.088, -radial_w * 0.96),
        (0.095, -radial_w * 0.72),
        (0.072, -radial_w * 0.62),
        (0.072, radial_w * 0.62),
        (0.095, radial_w * 0.72),
        (0.088, radial_w * 0.96),
        (0.032, radial_w * 0.96),
    ]
    race = build_revolved_profile(f"{prefix}_BearingRace", bearing_profile, segments=24, mat=mat_gunmetal, parent=grp)
    race.location = (radius, 0.0, 0.0)
    race.rotation_euler = (0.0, math.pi / 2, 0.0)

    # Glowing bearing seal ring inside race
    seal = build_revolved_profile(
        f"{prefix}_BearingGlow",
        [(0.048, -0.014), (0.068, -0.014), (0.068, 0.014), (0.048, 0.014)],
        segments=24,
        mat=mat_amber_glow,
        parent=grp,
    )
    seal.location = (radius - radial_w * 0.92, 0.0, 0.0)
    seal.rotation_euler = (0.0, math.pi / 2, 0.0)

    # Twin recessed ceramic/brass hex socket pins on top and bottom cheeks
    for side in (-1, 1):
        pin_bm = bmesh.new()
        bmesh.ops.create_cone(pin_bm, cap_ends=True, segments=6, radius1=0.022, radius2=0.016, depth=depth_z * 1.72)
        pin_mesh = bpy.data.meshes.new(f"{prefix}_SocketPin_{'P' if side > 0 else 'N'}")
        pin_bm.to_mesh(pin_mesh)
        pin_bm.free()
        pin = bpy.data.objects.new(pin_mesh.name, pin_mesh)
        pin.location = (math.cos(side * 0.055) * (radius + radial_w * 0.12), math.sin(side * 0.055) * (radius + radial_w * 0.12), 0.0)
        pin.data.materials.append(mat_ceramic)
        set_smooth(pin)
        link_obj(pin, grp)

    return grp


def create_airfoil_turbine_blade(name, mat_body, mat_edge, parent=None):
    """
    Lofts a custom twisted scythe/airfoil turbine vane across 4 spanwise stations
    (replacing plain flat box blades).
    """
    stations = [
        # (z, scale_chord, scale_thick, twist_deg, sweep_x)
        (-0.165, 0.72, 1.15, -14.0, -0.01),
        (-0.055, 1.08, 1.0, 4.0, 0.018),
        (0.055, 1.14, 0.92, 22.0, 0.025),
        (0.165, 0.76, 0.72, 34.0, -0.006),
    ]
    # Classic asymmetric airfoil cross-section in local (x_radial, y_tangential)
    airfoil_pts = [
        (0.072, 0.0),      # leading edge
        (0.042, 0.022),    # upper cambered shoulder
        (-0.015, 0.018),
        (-0.068, 0.004),   # razor trailing edge
        (-0.068, -0.004),
        (-0.015, -0.011),  # lower concave face
        (0.042, -0.012),
    ]

    bm = bmesh.new()
    rings = []
    for z, sc, st, tw, sw in stations:
        rad = math.radians(tw)
        ct, stw = math.cos(rad), math.sin(rad)
        ring = []
        for ax, ay in airfoil_pts:
            px = ax * sc
            py = ay * st
            rx = px * ct - py * stw + sw
            ry = px * stw + py * ct
            ring.append(bm.verts.new((rx, ry, z)))
        rings.append(ring)

    n = len(airfoil_pts)
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for j in range(n):
            j2 = (j + 1) % n
            bm.faces.new((a[j], b[j], b[j2], a[j2]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat_body)
    set_smooth(obj)
    link_obj(obj, parent)

    # Curved brass leading-edge spar tube tracing the twisted vane nose
    bm_e = bmesh.new()
    e_rings = []
    for z, sc, _st, tw, sw in stations:
        rad = math.radians(tw)
        ct, stw = math.cos(rad), math.sin(rad)
        px = 0.071 * sc
        cx = px * ct + sw
        cy = px * stw
        ring = []
        for k in range(6):
            ka = (k / 6) * math.tau
            ring.append(bm_e.verts.new((cx + math.cos(ka) * 0.011, cy + math.sin(ka) * 0.011, z)))
        e_rings.append(ring)
    for i in range(len(e_rings) - 1):
        a, b = e_rings[i], e_rings[i + 1]
        for j in range(6):
            j2 = (j + 1) % 6
            bm_e.faces.new((a[j], b[j], b[j2], a[j2]))
    bm_e.faces.new(e_rings[0][::-1])
    bm_e.faces.new(e_rings[-1])
    bmesh.ops.recalc_face_normals(bm_e, faces=bm_e.faces)
    emesh = bpy.data.meshes.new(f"{name}_Edge")
    bm_e.to_mesh(emesh)
    bm_e.free()
    eobj = bpy.data.objects.new(emesh.name, emesh)
    eobj.data.materials.append(mat_edge)
    set_smooth(eobj)
    link_obj(eobj, parent)

    return obj


def build_cnc_gimbal_ring(prefix, major_r, radial_w, depth_z, collar_count, bolt_count, main_mat, parent):
    grp = create_empty(f"{prefix}_Group", parent)

    hr = radial_w * 0.5
    hz = depth_z * 0.5
    c = min(radial_w * 0.25, hz * 0.42)
    profile = [
        (major_r - hr + c, -hz),
        (major_r + hr - c, -hz),
        (major_r + hr, -hz + c * 0.7),
        (major_r + hr * 1.12, 0.0),  # crisp outer aerodynamic spine ridge!
        (major_r + hr, hz - c * 0.7),
        (major_r + hr - c, hz),
        (major_r - hr + c, hz),
        (major_r - hr, hz - c),
        (major_r - hr * 0.92, 0.0),  # recessed inner groove
        (major_r - hr, -hz + c),
    ]
    build_revolved_profile(f"{prefix}_Chassis", profile, segments=112, mat=main_mat, parent=grp)

    # Flanking machined brass bevel rails on +Z and -Z faces
    for side in (-1, 1):
        rr = radial_w * 0.21
        rz = depth_z * 0.14
        rail_prof = [
            (major_r - rr, side * depth_z * 0.52 - rz * 0.5),
            (major_r + rr, side * depth_z * 0.52 - rz * 0.5),
            (major_r + rr * 0.72, side * depth_z * 0.52 + rz * 0.75 * side),
            (major_r - rr * 0.72, side * depth_z * 0.52 + rz * 0.75 * side),
        ]
        # Ensure consistent winding
        if side < 0:
            rail_prof = rail_prof[::-1]
        build_revolved_profile(
            f"{prefix}_BrassRail_{'P' if side > 0 else 'N'}",
            rail_prof,
            segments=112,
            mat=mat_brass,
            parent=grp,
        )

    # Inner recessed luminous amber conduit channel
    build_revolved_profile(
        f"{prefix}_Conduit",
        [
            (major_r - hr * 1.02, -depth_z * 0.13),
            (major_r - hr * 0.86, -depth_z * 0.13),
            (major_r - hr * 0.86, depth_z * 0.13),
            (major_r - hr * 1.02, depth_z * 0.13),
        ],
        segments=96,
        mat=mat_amber_glow,
        parent=grp,
    )

    # Sculpted curved armor yoke bearing housings (replaces plain cube collars!)
    for i in range(collar_count):
        ang = (i / collar_count) * math.tau
        build_sculpted_collar_yoke(f"{prefix}_Collar_{i}", major_r, radial_w, depth_z, ang, grp)

    # Precision conical hex studs along perimeter
    for i in range(bolt_count):
        ang = (i / bolt_count) * math.tau
        if i % (bolt_count // collar_count) == 0:
            continue
        x = math.cos(ang) * major_r
        y = math.sin(ang) * major_r
        bm_b = bmesh.new()
        bmesh.ops.create_cone(bm_b, cap_ends=True, segments=6, radius1=0.025, radius2=0.015, depth=depth_z * 1.56)
        bolt_mesh = bpy.data.meshes.new(f"{prefix}_Bolt_{i}")
        bm_b.to_mesh(bolt_mesh)
        bm_b.free()
        bolt = bpy.data.objects.new(bolt_mesh.name, bolt_mesh)
        bolt.location = (x, y, 0.0)
        bolt.rotation_euler = (0.0, 0.0, ang)
        bolt.data.materials.append(mat_brass)
        set_smooth(bolt)
        link_obj(bolt, grp)

    return grp


def build_sculpted_relay_drone(index, radius, angle, z, parent):
    """
    Replaces flat paddle drones with a stealth delta-wing orbital interceptor craft:
    - Multi-station lofted diamond fuselage
    - Swept gull-wing razor-tapered radiator vanes (custom bmesh polygons)
    - Twin cylindrical sensor nacelles + glowing ion thruster nozzle ring
    - Telescoping needle antenna with concentric signal ring & glowing beacon
    """
    d = create_empty(f"Drone_{index}", parent)
    d.location = (math.cos(angle) * radius, math.sin(angle) * radius, z)
    d.rotation_euler = (0.0, 0.0, angle + math.pi)

    # 1. Lofted sleek diamond hull facing +X (toward core!)
    hull_stations = [
        # (x, half_w, half_h, z_off)
        (-0.24, 0.055, 0.036, 0.005),  # stern thruster bay
        (-0.08, 0.105, 0.064, 0.008),  # armored mid-frame
        (0.08, 0.078, 0.048, -0.004),  # forward sensor bay
        (0.28, 0.012, 0.010, -0.010),  # razor nose cone
    ]
    bm_h = bmesh.new()
    h_rings = []
    for hx, hw, hh, hz in hull_stations:
        pts = [
            (hx, 0.0, hz + hh),
            (hx, hw * 0.68, hz + hh * 0.42),
            (hx, hw, hz),
            (hx, hw * 0.62, hz - hh * 0.65),
            (hx, 0.0, hz - hh * 0.85),
            (hx, -hw * 0.62, hz - hh * 0.65),
            (hx, -hw, hz),
            (hx, -hw * 0.68, hz + hh * 0.42),
        ]
        h_rings.append([bm_h.verts.new(p) for p in pts])
    n = len(h_rings[0])
    for i in range(len(h_rings) - 1):
        a, b = h_rings[i], h_rings[i + 1]
        for j in range(n):
            j2 = (j + 1) % n
            bm_h.faces.new((a[j], b[j], b[j2], a[j2]))
    bm_h.faces.new(h_rings[0][::-1])
    bm_h.faces.new(h_rings[-1])
    bmesh.ops.recalc_face_normals(bm_h, faces=bm_h.faces)
    hm = bpy.data.meshes.new(f"Drone_Hull_{index}")
    bm_h.to_mesh(hm)
    bm_h.free()
    hull = bpy.data.objects.new(hm.name, hm)
    hull.data.materials.append(mat_gunmetal)
    set_smooth(hull)
    link_obj(hull, d)

    # Ceramic forward visor cap strip
    bm_v = bmesh.new()
    vpts = [
        (0.06, 0.0, 0.044),
        (0.09, 0.042, 0.025),
        (0.22, 0.0, -0.002),
        (0.09, -0.042, 0.025),
    ]
    vv = [bm_v.verts.new(p) for p in vpts]
    bm_v.faces.new(vv)
    bmesh.ops.solidify(bm_v, geom=bm_v.faces[:], thickness=0.012)
    bmesh.ops.recalc_face_normals(bm_v, faces=bm_v.faces)
    vm = bpy.data.meshes.new(f"Drone_Visor_{index}")
    bm_v.to_mesh(vm)
    bm_v.free()
    visor = bpy.data.objects.new(vm.name, vm)
    visor.data.materials.append(mat_amber_glow)
    set_smooth(visor)
    link_obj(visor, d)

    # 2. Swept gull-wing razor delta vanes (left + right mirrored!)
    for side in (-1, 1):
        bm_w = bmesh.new()
        w_root = [
            (0.06, side * 0.065, 0.012),
            (-0.19, side * 0.072, 0.008),
            (-0.19, side * 0.072, -0.010),
            (0.06, side * 0.065, -0.006),
        ]
        w_mid = [
            (-0.04, side * 0.21, 0.045),
            (-0.22, side * 0.215, 0.038),
            (-0.22, side * 0.215, 0.026),
            (-0.04, side * 0.21, 0.033),
        ]
        w_tip = [
            (-0.17, side * 0.34, -0.018),
            (-0.26, side * 0.33, -0.021),
            (-0.26, side * 0.33, -0.027),
            (-0.17, side * 0.34, -0.024),
        ]
        wr = [bm_w.verts.new(p) for p in w_root]
        wm_v = [bm_w.verts.new(p) for p in w_mid]
        wt = [bm_w.verts.new(p) for p in w_tip]
        for r1, r2 in ((wr, wm_v), (wm_v, wt)):
            for j in range(4):
                j2 = (j + 1) % 4
                bm_w.faces.new((r1[j], r2[j], r2[j2], r1[j2]))
        bm_w.faces.new(wr[::-1])
        bm_w.faces.new(wt)
        bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
        wm = bpy.data.meshes.new(f"Drone_Wing_{index}_{'L' if side < 0 else 'R'}")
        bm_w.to_mesh(wm)
        bm_w.free()
        wing = bpy.data.objects.new(wm.name, wm)
        wing.data.materials.append(mat_brass)
        set_smooth(wing)
        link_obj(wing, d)

        # Under-wing sensor nacelle pod
        nac = build_revolved_profile(
            f"Drone_Nacelle_{index}_{'L' if side < 0 else 'R'}",
            [(0.008, -0.095), (0.024, -0.06), (0.026, 0.035), (0.008, 0.095)],
            segments=12,
            mat=mat_carbon,
            parent=d,
        )
        nac.location = (-0.11, side * 0.16, -0.008)
        nac.rotation_euler = (0.0, math.pi / 2, 0.0)

    # 3. Glowing aft ion thruster ring
    thruster = build_revolved_profile(
        f"Drone_Thruster_{index}",
        [(0.022, -0.022), (0.044, -0.022), (0.044, 0.01), (0.022, 0.01)],
        segments=16,
        mat=mat_amber_glow,
        parent=d,
    )
    thruster.location = (-0.25, 0.0, 0.005)
    thruster.rotation_euler = (0.0, math.pi / 2, 0.0)

    # 4. Telescoping tapered antenna mast + signal collar + beacon
    mast = build_revolved_profile(
        f"Drone_Mast_{index}",
        [(0.018, 0.0), (0.012, 0.14), (0.009, 0.28), (0.005, 0.44)],
        segments=10,
        mat=mat_brass,
        parent=d,
    )
    mast.location = (-0.09, 0.0, 0.05)

    dish = build_revolved_profile(
        f"Drone_Dish_{index}",
        [(0.012, 0.0), (0.056, 0.022), (0.062, 0.03), (0.012, 0.01)],
        segments=18,
        mat=mat_ceramic,
        parent=d,
    )
    dish.location = (-0.09, 0.0, 0.22)

    bm_tip = bmesh.new()
    bmesh.ops.create_uvsphere(bm_tip, u_segments=12, v_segments=10, radius=0.030)
    mtip = bpy.data.meshes.new(f"Drone_Beacon_{index}")
    bm_tip.to_mesh(mtip)
    bm_tip.free()
    tip = bpy.data.objects.new(mtip.name, mtip)
    tip.location = (-0.09, 0.0, 0.50)
    tip.data.materials.append(mat_amber_glow)
    set_smooth(tip)
    link_obj(tip, d)


def build_polar_turbine_bell(tag, sign, parent):
    """
    Replaces simple stacked cylinders with a sculpted aerospace turbine bell,
    8 curved arched flying-buttress ribs, recessed glowing lens ring & 3-prong crown emitter.
    """
    pg = create_empty(f"PolarHub_{tag}", parent)
    pg.location = (0.0, 0.0, sign * 0.90)
    if sign < 0:
        pg.rotation_euler = (math.pi, 0.0, 0.0)

    # Smooth curved bell silhouette
    bell_prof = [
        (0.18, 0.0),
        (0.46, 0.02),
        (0.48, 0.07),
        (0.41, 0.14),
        (0.32, 0.24),
        (0.24, 0.34),
        (0.14, 0.44),
        (0.08, 0.50),
        (0.02, 0.52),
    ]
    build_revolved_profile(f"Hub_Bell_{tag}", bell_prof, segments=48, mat=mat_gunmetal, parent=pg)

    # Brass stepped base collar & luminous aperture ring
    build_revolved_profile(
        f"Hub_BrassRing_{tag}",
        [(0.43, 0.03), (0.50, 0.055), (0.49, 0.095), (0.41, 0.095)],
        segments=48,
        mat=mat_brass,
        parent=pg,
    )
    build_revolved_profile(
        f"Hub_GlowRing_{tag}",
        [(0.34, 0.16), (0.39, 0.17), (0.37, 0.205), (0.32, 0.195)],
        segments=48,
        mat=mat_amber_glow,
        parent=pg,
    )

    # 8 arched flying-buttress ribs curving from outer flange into upper spindle
    for i in range(8):
        ang = (i / 8) * math.tau
        bm_r = bmesh.new()
        r_pts = [
            (0.46, 0.06),
            (0.48, 0.12),
            (0.39, 0.26),
            (0.24, 0.39),
            (0.14, 0.44),
            (0.12, 0.38),
            (0.25, 0.28),
            (0.36, 0.15),
            (0.40, 0.06),
        ]
        # Build arched rib extruded in +/-Y
        hy = 0.017
        side_a = [bm_r.verts.new((rx, -hy, rz)) for rx, rz in r_pts]
        side_b = [bm_r.verts.new((rx, hy, rz)) for rx, rz in r_pts]
        m = len(r_pts)
        for j in range(m):
            j2 = (j + 1) % m
            bm_r.faces.new((side_a[j], side_b[j], side_b[j2], side_a[j2]))
        bm_r.faces.new(side_a[::-1])
        bm_r.faces.new(side_b)
        bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
        rm = bpy.data.meshes.new(f"Hub_Rib_{tag}_{i}")
        bm_r.to_mesh(rm)
        bm_r.free()
        r_obj = bpy.data.objects.new(rm.name, rm)
        r_obj.rotation_euler = (0.0, 0.0, ang)
        r_obj.data.materials.append(mat_brass)
        add_bevel(r_obj, width=0.004, segments=1)
        set_smooth(r_obj)
        link_obj(r_obj, pg)

    # 3-prong sculpted emitter crown at tip
    for k in range(3):
        ka = (k / 3) * math.tau
        bm_p = bmesh.new()
        p_ring_0 = [bm_p.verts.new((0.065 + math.cos(a) * 0.018, math.sin(a) * 0.018, 0.44)) for a in (0, 2.094, 4.188)]
        p_ring_1 = [bm_p.verts.new((0.095 + math.cos(a) * 0.011, math.sin(a) * 0.011, 0.56)) for a in (0, 2.094, 4.188)]
        for j in range(3):
            j2 = (j + 1) % 3
            bm_p.faces.new((p_ring_0[j], p_ring_1[j], p_ring_1[j2], p_ring_0[j2]))
        bm_p.faces.new(p_ring_0[::-1])
        bm_p.faces.new(p_ring_1)
        bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
        pm = bpy.data.meshes.new(f"Hub_Prong_{tag}_{k}")
        bm_p.to_mesh(pm)
        bm_p.free()
        prong = bpy.data.objects.new(pm.name, pm)
        prong.rotation_euler = (0.0, 0.0, ka)
        prong.data.materials.append(mat_ceramic)
        set_smooth(prong)
        link_obj(prong, pg)

    # Central glowing emitter pearl
    bm_pearl = bmesh.new()
    bmesh.ops.create_uvsphere(bm_pearl, u_segments=16, v_segments=12, radius=0.052)
    m_pearl = bpy.data.meshes.new(f"Hub_CorePearl_{tag}")
    bm_pearl.to_mesh(m_pearl)
    bm_pearl.free()
    pearl = bpy.data.objects.new(m_pearl.name, m_pearl)
    pearl.location = (0.0, 0.0, 0.52)
    pearl.data.materials.append(mat_amber_glow)
    set_smooth(pearl)
    link_obj(pearl, pg)


# ---------------------------------------------------------------------------
# Assemble Helios-9 Core Mark II
# ---------------------------------------------------------------------------
root = create_empty("Helios9_Root")

# 1. Inner Core Reactor Sphere (safely inside geodesic cage)
bm_core = bmesh.new()
bmesh.ops.create_icosphere(bm_core, subdivisions=4, radius=0.63)
for v in bm_core.verts:
    p = v.co.normalized()
    ridge = math.sin(p.x * 8.5 + p.y * 5.2) * math.cos(p.z * 7.8 - p.x * 4.2)
    v.co *= 1.0 + ridge * 0.025
mesh_core = bpy.data.meshes.new("Core_ReactorOrb")
bm_core.to_mesh(mesh_core)
bm_core.free()
core_obj = bpy.data.objects.new("Core_ReactorOrb", mesh_core)
core_obj.data.materials.append(mat_core_obsidian)
set_smooth(core_obj)
link_obj(core_obj, root)

for z_off, rad, thick in ((0.0, 0.66, 0.02), (0.19, 0.625, 0.013), (-0.19, 0.625, 0.013)):
    build_revolved_profile(
        f"Core_GlowBand_{z_off:+.2f}",
        [
            (rad - thick * 0.5, z_off - thick * 0.7),
            (rad + thick * 0.5, z_off - thick * 0.7),
            (rad + thick * 0.5, z_off + thick * 0.7),
            (rad - thick * 0.5, z_off + thick * 0.7),
        ],
        segments=72,
        mat=mat_amber_glow,
        parent=root,
    )

# 2. Geodesic Armor Cage + Machined Junction Node Hubs at every vertex!
bm_cage = bmesh.new()
bmesh.ops.create_icosphere(bm_cage, subdivisions=1, radius=0.94)
cage_verts = [v.co.copy() for v in bm_cage.verts]
mesh_cage = bpy.data.meshes.new("Core_ArmorLattice")
bm_cage.to_mesh(mesh_cage)
bm_cage.free()
cage_obj = bpy.data.objects.new("Core_ArmorLattice", mesh_cage)
cage_obj.data.materials.append(mat_brass)
wf = cage_obj.modifiers.new("Wireframe", type='WIREFRAME')
wf.thickness = 0.032
wf.use_even_offset = True
wf.use_replace = True
add_bevel(cage_obj, width=0.004, segments=1)
link_obj(cage_obj, root)

# Attach spherical machined node hubs to the armor lattice so it moves together!
for idx, vc in enumerate(cage_verts):
    bm_n = bmesh.new()
    bmesh.ops.create_uvsphere(bm_n, u_segments=10, v_segments=8, radius=0.048)
    nm = bpy.data.meshes.new(f"LatticeNode_{idx}")
    bm_n.to_mesh(nm)
    bm_n.free()
    n_obj = bpy.data.objects.new(nm.name, nm)
    n_obj.location = vc
    n_obj.data.materials.append(mat_gunmetal)
    set_smooth(n_obj)
    link_obj(n_obj, cage_obj)

# Inner glowing energy lattice
bm_inner_net = bmesh.new()
bmesh.ops.create_icosphere(bm_inner_net, subdivisions=1, radius=0.855)
mesh_inner_net = bpy.data.meshes.new("Core_EnergyLattice")
bm_inner_net.to_mesh(mesh_inner_net)
bm_inner_net.free()
net_obj = bpy.data.objects.new("Core_EnergyLattice", mesh_inner_net)
net_obj.data.materials.append(mat_amber_glow)
wf2 = net_obj.modifiers.new("Wireframe", type='WIREFRAME')
wf2.thickness = 0.011
wf2.use_even_offset = True
wf2.use_replace = True
link_obj(net_obj, root)

# 3. Equatorial Turbine Shroud with Custom Twisted Airfoil Blades
shroud_grp = create_empty("Core_TurbineShroud", root)
for z_s, s_name in ((0.168, "Top"), (-0.168, "Bot")):
    build_revolved_profile(
        f"TurbineShroud_Rail{s_name}",
        [
            (1.06, z_s - 0.022),
            (1.16, z_s - 0.022),
            (1.18, z_s),
            (1.15, z_s + 0.024),
            (1.06, z_s + 0.024),
        ],
        segments=96,
        mat=mat_gunmetal,
        parent=shroud_grp,
    )
build_revolved_profile(
    "TurbineShroud_Glow",
    [(1.06, -0.012), (1.08, -0.012), (1.08, 0.012), (1.06, 0.012)],
    segments=96,
    mat=mat_amber_glow,
    parent=shroud_grp,
)

for i in range(24):
    ang = (i / 24) * math.tau
    blade_grp = create_empty(f"TurbineBlade_{i}", shroud_grp)
    blade_grp.location = (math.cos(ang) * 1.11, math.sin(ang) * 1.11, 0.0)
    blade_grp.rotation_euler = (0.0, 0.0, ang)
    create_airfoil_turbine_blade(f"Blade_Airfoil_{i}", mat_carbon, mat_brass, blade_grp)

# 4. Sculpted Polar Turbine Bells (8 buttress ribs + 3-prong crowns!)
build_polar_turbine_bell("Top", 1, root)
build_polar_turbine_bell("Bottom", -1, root)

# 5. Physically Locked Triple-Gimbal CNC Rings (sculpted curved yoke collars!)
gimbal_outer = build_cnc_gimbal_ring("Gimbal_Outer", 2.38, 0.145, 0.15, 4, 16, mat_gunmetal, root)
gimbal_outer.rotation_euler = (math.radians(74), math.radians(12), math.radians(20))

# Outer sleek floating vernier arc-fins attached to outer gimbal perimeter
for i in range(4):
    ang = (i / 4) * math.tau + math.pi / 4
    arc = build_curved_arc_fin(
        f"Outer_VernierArc_{i}",
        radius=2.66,
        arc_span=0.58,
        r_inner=-0.055,
        r_outer=0.045,
        thickness_z=0.036,
        segments=20,
        mat=mat_brass,
        parent=gimbal_outer,
        taper_ends=True,
    )
    arc.rotation_euler = (0.0, 0.0, ang)

# Mid gimbal strictly rotates around local X axle!
gimbal_mid = build_cnc_gimbal_ring("Gimbal_Mid", 1.92, 0.155, 0.165, 4, 16, mat_gunmetal, gimbal_outer)
gimbal_mid.rotation_euler = (math.radians(52), 0.0, 0.0)

# Inner gimbal strictly rotates around local Y axle!
gimbal_inner = build_cnc_gimbal_ring("Gimbal_Inner", 1.48, 0.12, 0.13, 4, 12, mat_carbon, gimbal_mid)
gimbal_inner.rotation_euler = (0.0, math.radians(48), 0.0)

# Sculpted tapered stepped axle trunnions spanning collar-to-collar
for s in (-1, 1):
    ax_om = build_revolved_profile(
        f"Axle_OuterMid_{'P' if s > 0 else 'N'}",
        [(0.025, -0.23), (0.055, -0.21), (0.042, -0.10), (0.052, 0.0), (0.042, 0.10), (0.055, 0.21), (0.025, 0.23)],
        segments=18,
        mat=mat_brass,
        parent=gimbal_outer,
    )
    ax_om.location = (s * 2.15, 0.0, 0.0)
    ax_om.rotation_euler = (0.0, math.pi / 2, 0.0)

    ax_mi = build_revolved_profile(
        f"Axle_MidInner_{'P' if s > 0 else 'N'}",
        [(0.022, -0.22), (0.048, -0.20), (0.036, -0.09), (0.045, 0.0), (0.036, 0.09), (0.048, 0.20), (0.022, 0.22)],
        segments=18,
        mat=mat_brass,
        parent=gimbal_mid,
    )
    ax_mi.location = (0.0, s * 1.70, 0.0)
    ax_mi.rotation_euler = (math.pi / 2, 0.0, 0.0)

    pin_ic = build_revolved_profile(
        f"Pin_InnerCore_{'P' if s > 0 else 'N'}",
        [(0.014, -0.11), (0.034, -0.08), (0.026, 0.06), (0.014, 0.11)],
        segments=14,
        mat=mat_amber_glow,
        parent=gimbal_inner,
    )
    pin_ic.location = (s * 1.38, 0.0, 0.0)
    pin_ic.rotation_euler = (0.0, math.pi / 2, 0.0)

# 6. Six Sculpted Stealth Delta-Wing Orbital Relay Drones
drone_grp = create_empty("Orbital_Drones", root)
for i in range(6):
    ang = (i / 6) * math.tau + 0.25
    r = 3.12 + (0.28 if i % 2 == 0 else -0.08)
    z = 0.24 * math.sin(i * 1.9)
    build_sculpted_relay_drone(i, r, ang, z, drone_grp)

# ---------------------------------------------------------------------------
# Studio Lighting & Camera Preview
# ---------------------------------------------------------------------------
world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
scene.world = world
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.016, 0.026, 0.052, 1.0)
    bg.inputs[1].default_value = 1.0


def add_area_light(name, loc, target, energy, color, size):
    data = bpy.data.lights.new(name=name, type='AREA')
    data.energy = energy
    data.color = color
    data.size = size
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    direction = Vector(target) - Vector(loc)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(obj)
    return obj


add_area_light("Key_Warm", (5.8, -5.4, 5.2), (0, 0, 0), 1050, (1.0, 0.87, 0.68), 4.0)
add_area_light("Rim_Cool", (-6.4, 5.0, 3.4), (0, 0, 0), 900, (0.48, 0.72, 1.0), 4.5)
add_area_light("Fill_Under", (0.5, -3.5, -4.5), (0, 0, 0), 300, (0.92, 0.64, 0.28), 5.0)

cam_data = bpy.data.cameras.new("PreviewCamera")
cam_data.lens = 40
cam_obj = bpy.data.objects.new("PreviewCamera", cam_data)
cam_obj.location = (5.8, -8.2, 3.55)
direction = Vector((0, 0, 0.0)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

bpy.ops.object.select_all(action='DESELECT')
for obj in root_col.objects:
    obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials='EXPORT',
    export_texcoords=True,
    export_normals=True,
)

scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = PREVIEW_PATH
bpy.ops.render.render(write_still=True)

print("DONE_MARK_II")
print("BLEND:", BLEND_PATH, os.path.getsize(BLEND_PATH))
print("GLB:", GLB_PATH, os.path.getsize(GLB_PATH))
print("PREVIEW:", PREVIEW_PATH, os.path.getsize(PREVIEW_PATH))
