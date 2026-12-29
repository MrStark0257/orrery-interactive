"""
Builds a high-detail hard-surface AAA sci-fi centerpiece in Blender:
  "Helios-9 Orbital Core"
Features:
  - Sculpted dark obsidian inner plasma core (UV sphere with organic multi-wave ridges)
  - Geodesic beveled carbon-armor containment cage (real thickness struts, not thin lines!)
  - Multi-stepped CNC polar turbine housings with recessed brass cooling vents & bolts
  - 24 pitched armored turbine shutter blades with brushed brass leading edges
  - Physically nested triple-gimbal CNC rings (extruded rectangular beveled profiles,
    flanking chamfered brass rails, bolted flange collars, radial rivets, luminous conduits,
    and articulated axle trunnion hinges linking outer -> mid -> inner rings)
  - 6 sleek faceted orbital relay drones with twin swept stabilizer fins & antenna beacons
  - PBR materials tuned specifically for glTF 2.0 export (metallic/roughness + emissive)
  - Studio 3-point lighting + camera + Cycles/EEVEE preview render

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

# ---------------------------------------------------------------------------
# Clean scene safely (never call read_factory_settings inside live MCP!)
# ---------------------------------------------------------------------------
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

# Create organized collection
col_name = "Helios9_Core"
if col_name in bpy.data.collections:
    root_col = bpy.data.collections[col_name]
else:
    root_col = bpy.data.collections.new(col_name)
    scene.collection.children.link(root_col)


def link_obj(obj, parent=None):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    root_col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Materials (glTF 2.0 PBR compatible Principled BSDF)
# ---------------------------------------------------------------------------
def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.4, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


mat_brass = make_pbr_mat("Mat_MachinedBrass", (0.85, 0.59, 0.22), metallic=0.95, roughness=0.22)
mat_gunmetal = make_pbr_mat("Mat_AnodizedGunmetal", (0.14, 0.19, 0.28), metallic=0.86, roughness=0.33)
mat_carbon = make_pbr_mat("Mat_CarbonArmor", (0.06, 0.085, 0.13), metallic=0.58, roughness=0.44)
mat_ceramic = make_pbr_mat("Mat_IceCeramic", (0.84, 0.89, 0.94), metallic=0.12, roughness=0.28)
mat_amber_glow = make_pbr_mat(
    "Mat_AmberConduit",
    (1.0, 0.84, 0.52),
    metallic=0.15,
    roughness=0.15,
    emission=(0.98, 0.65, 0.18),
    emission_strength=4.5,
)
mat_core_obsidian = make_pbr_mat(
    "Mat_CoreReactor",
    (0.025, 0.035, 0.06),
    metallic=0.78,
    roughness=0.22,
    emission=(0.0, 0.0, 0.0),
    emission_strength=0.0,
)


def set_smooth(obj):
    if obj.type != 'MESH' or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
    obj.data.update()


def add_bevel(obj, width=0.012, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)
    return mod


def create_empty(name, parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.empty_display_size = 0.25
    return link_obj(emp, parent)


def create_ring_profile_mesh(name, major_r, width_radial, depth_z, bevel_cut=0.015, segments=96):
    """
    Creates an octagonal/chamfered CNC ring mesh revolved cleanly around Z axis.
    """
    hr = width_radial * 0.5
    hz = depth_z * 0.5
    c = min(bevel_cut, hr * 0.45, hz * 0.45)

    # 8-point chamfered rectangle cross section in (r, z)
    profile = [
        (major_r - hr + c, -hz),
        (major_r + hr - c, -hz),
        (major_r + hr, -hz + c),
        (major_r + hr, hz - c),
        (major_r + hr - c, hz),
        (major_r - hr + c, hz),
        (major_r - hr, hz - c),
        (major_r - hr, -hz + c),
    ]

    bm = bmesh.new()
    rings = []
    for i in range(segments):
        ang = (i / segments) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        ring_verts = []
        for r, z in profile:
            v = bm.verts.new((r * ca, r * sa, z))
            ring_verts.append(v)
        rings.append(ring_verts)

    n = len(profile)
    for i in range(segments):
        a = rings[i]
        b = rings[(i + 1) % segments]
        for j in range(n):
            j2 = (j + 1) % n
            bm.faces.new((a[j], b[j], b[j2], a[j2]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    set_smooth(obj)
    return link_obj(obj)


def create_box(name, size, location=(0, 0, 0), rotation=(0, 0, 0), mat=None, bevel=0.008, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size[0], size[1], size[2], 1.0)))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    return link_obj(obj, parent)


def create_cylinder(name, radius, depth, verts=16, location=(0, 0, 0), rotation=(0, 0, 0), mat=None, bevel=0.004, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=verts,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    set_smooth(obj)
    return link_obj(obj, parent)


def build_cnc_gimbal_ring(prefix, major_r, radial_w, depth_z, collar_count, bolt_count, main_mat, parent):
    grp = create_empty(f"{prefix}_Group", parent)

    # Primary chamfered gunmetal chassis rail
    chassis = create_ring_profile_mesh(
        f"{prefix}_Chassis", major_r, radial_w, depth_z, bevel_cut=radial_w * 0.24, segments=112
    )
    chassis.data.materials.append(main_mat)
    chassis.parent = grp

    # Flanking machined brass bevel rails on +Z and -Z faces
    for side in (-1, 1):
        rail = create_ring_profile_mesh(
            f"{prefix}_BrassRail_{'P' if side > 0 else 'N'}",
            major_r,
            radial_w * 0.42,
            depth_z * 0.24,
            bevel_cut=0.006,
            segments=112,
        )
        rail.location.z = side * (depth_z * 0.56)
        rail.data.materials.append(mat_brass)
        rail.parent = grp

    # Inner recessed luminous amber conduit channel
    conduit = create_ring_profile_mesh(
        f"{prefix}_Conduit",
        major_r - radial_w * 0.55,
        radial_w * 0.16,
        depth_z * 0.28,
        bevel_cut=0.004,
        segments=96,
    )
    conduit.data.materials.append(mat_amber_glow)
    conduit.parent = grp

    # Heavy bolted armor collars & clamp brackets
    for i in range(collar_count):
        ang = (i / collar_count) * math.tau
        x = math.cos(ang) * major_r
        y = math.sin(ang) * major_r
        collar = create_box(
            f"{prefix}_Collar_{i}",
            (radial_w * 1.48, radial_w * 1.65, depth_z * 1.42),
            location=(x, y, 0.0),
            rotation=(0.0, 0.0, ang),
            mat=mat_brass,
            bevel=0.01,
            parent=grp,
        )
        cap = create_box(
            f"{prefix}_ClampCap_{i}",
            (radial_w * 1.64, radial_w * 0.65, depth_z * 1.56),
            location=(x, y, 0.0),
            rotation=(0.0, 0.0, ang),
            mat=mat_carbon,
            bevel=0.006,
            parent=grp,
        )
        _ = (collar, cap)

    # Radial precision hex bolts around perimeter
    for i in range(bolt_count):
        ang = (i / bolt_count) * math.tau
        if i % (bolt_count // collar_count) == 0:
            continue
        x = math.cos(ang) * major_r
        y = math.sin(ang) * major_r
        create_cylinder(
            f"{prefix}_Bolt_{i}",
            radius=0.022,
            depth=depth_z * 1.46,
            verts=6,
            location=(x, y, 0.0),
            rotation=(0.0, 0.0, ang),
            mat=mat_brass,
            bevel=0.003,
            parent=grp,
        )

    return grp


# ---------------------------------------------------------------------------
# Build Assembly
# ---------------------------------------------------------------------------
root = create_empty("Helios9_Root")

# 1. Inner Core (sculpted dark obsidian sphere safely inside geodesic armor cage)
# Face-center inradius of icosphere radius 0.90 is ~0.69; keep core at 0.63 so ZERO clipping!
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

# Glowing recessed equatorial core rings wrapped tightly around the obsidian orb
for z_off, rad, thick in ((0.0, 0.66, 0.022), (0.19, 0.625, 0.014), (-0.19, 0.625, 0.014)):
    cr = create_ring_profile_mesh(f"Core_GlowBand_{z_off:+.2f}", rad, thick, thick * 1.4, bevel_cut=0.004, segments=72)
    cr.location.z = z_off
    cr.data.materials.append(mat_amber_glow)
    cr.parent = root

# 2. Real thick geodesic containment armor cage (icosphere wireframe modifier!)
bm_cage = bmesh.new()
bmesh.ops.create_icosphere(bm_cage, subdivisions=1, radius=0.94)
mesh_cage = bpy.data.meshes.new("Core_ArmorLattice")
bm_cage.to_mesh(mesh_cage)
bm_cage.free()
cage_obj = bpy.data.objects.new("Core_ArmorLattice", mesh_cage)
cage_obj.data.materials.append(mat_brass)
wf = cage_obj.modifiers.new("Wireframe", type='WIREFRAME')
wf.thickness = 0.036
wf.use_even_offset = True
wf.use_replace = True
add_bevel(cage_obj, width=0.004, segments=1)
link_obj(cage_obj, root)

# Glowing inner lattice filaments cleanly between core (0.63) and outer brass cage (0.94)
bm_inner_net = bmesh.new()
bmesh.ops.create_icosphere(bm_inner_net, subdivisions=1, radius=0.86)
mesh_inner_net = bpy.data.meshes.new("Core_EnergyLattice")
bm_inner_net.to_mesh(mesh_inner_net)
bm_inner_net.free()
net_obj = bpy.data.objects.new("Core_EnergyLattice", mesh_inner_net)
net_obj.data.materials.append(mat_amber_glow)
wf2 = net_obj.modifiers.new("Wireframe", type='WIREFRAME')
wf2.thickness = 0.012
wf2.use_even_offset = True
wf2.use_replace = True
link_obj(net_obj, root)

# 3. Equatorial Turbine Shroud (connected structural collar + 24 pitched armor blades)
shroud_grp = create_empty("Core_TurbineShroud", root)
shroud_rail_top = create_ring_profile_mesh("TurbineShroud_RailTop", 1.11, 0.065, 0.04, bevel_cut=0.008, segments=96)
shroud_rail_top.location.z = 0.165
shroud_rail_top.data.materials.append(mat_gunmetal)
shroud_rail_top.parent = shroud_grp

shroud_rail_bot = create_ring_profile_mesh("TurbineShroud_RailBot", 1.11, 0.065, 0.04, bevel_cut=0.008, segments=96)
shroud_rail_bot.location.z = -0.165
shroud_rail_bot.data.materials.append(mat_gunmetal)
shroud_rail_bot.parent = shroud_grp

shroud_glow = create_ring_profile_mesh("TurbineShroud_Glow", 1.075, 0.018, 0.025, bevel_cut=0.004, segments=96)
shroud_glow.data.materials.append(mat_amber_glow)
shroud_glow.parent = shroud_grp

for i in range(24):
    ang = (i / 24) * math.tau
    r = 1.11
    x = math.cos(ang) * r
    y = math.sin(ang) * r
    blade_grp = create_empty(f"TurbineBlade_{i}", shroud_grp)
    blade_grp.location = (x, y, 0.0)
    blade_grp.rotation_euler = (0.0, 0.0, ang)

    create_box(
        f"Blade_Armor_{i}",
        (0.145, 0.028, 0.31),
        location=(0.0, 0.0, 0.0),
        rotation=(0.42, 0.0, 0.0),
        mat=mat_carbon,
        bevel=0.005,
        parent=blade_grp,
    )
    create_box(
        f"Blade_Trim_{i}",
        (0.028, 0.034, 0.24),
        location=(0.068, 0.0, 0.0),
        rotation=(0.42, 0.0, 0.0),
        mat=mat_brass,
        bevel=0.003,
        parent=blade_grp,
    )

# 4. Multi-stepped CNC Polar Spindle Housings (top +Z and bottom -Z in Blender Z-up)
for sign in (-1, 1):
    tag = "Top" if sign > 0 else "Bottom"
    pg = create_empty(f"PolarHub_{tag}", root)
    pg.location = (0.0, 0.0, sign * 0.90)
    if sign < 0:
        pg.rotation_euler = (math.pi, 0.0, 0.0)

    # Tiered lathe-style machined spindle stack
    create_cylinder(f"Hub_Base_{tag}", 0.44, 0.09, verts=32, location=(0, 0, 0.045), mat=mat_gunmetal, bevel=0.012, parent=pg)
    ring_col = create_ring_profile_mesh(f"Hub_BrassRing_{tag}", 0.43, 0.055, 0.045, bevel_cut=0.008, segments=64)
    ring_col.location.z = 0.09
    ring_col.data.materials.append(mat_brass)
    ring_col.parent = pg

    glow_col = create_ring_profile_mesh(f"Hub_GlowRing_{tag}", 0.36, 0.025, 0.03, bevel_cut=0.004, segments=64)
    glow_col.location.z = 0.16
    glow_col.data.materials.append(mat_amber_glow)
    glow_col.parent = pg

    create_cylinder(f"Hub_Mid_{tag}", 0.31, 0.15, verts=24, location=(0, 0, 0.18), mat=mat_carbon, bevel=0.012, parent=pg)
    create_cylinder(f"Hub_Spindle_{tag}", 0.14, 0.24, verts=16, location=(0, 0, 0.32), mat=mat_brass, bevel=0.008, parent=pg)
    create_cylinder(f"Hub_Tip_{tag}", 0.065, 0.10, verts=12, location=(0, 0, 0.45), mat=mat_ceramic, bevel=0.008, parent=pg)

# 5. Physically Nested Triple-Gimbal CNC Rings — STRICTLY HINGED ON TRUE AXLE AXES!
gimbal_outer = build_cnc_gimbal_ring("Gimbal_Outer", 2.38, 0.135, 0.145, 4, 16, mat_gunmetal, root)
gimbal_outer.rotation_euler = (math.radians(74), math.radians(12), math.radians(20))

# Outer->Mid axles lie along local X axis -> Mid MUST rotate purely around X!
gimbal_mid = build_cnc_gimbal_ring("Gimbal_Mid", 1.92, 0.15, 0.165, 4, 16, mat_gunmetal, gimbal_outer)
gimbal_mid.rotation_euler = (math.radians(52), 0.0, 0.0)

# Mid->Inner axles lie along Mid's local Y axis -> Inner MUST rotate purely around Y!
gimbal_inner = build_cnc_gimbal_ring("Gimbal_Inner", 1.48, 0.115, 0.125, 4, 12, mat_carbon, gimbal_mid)
gimbal_inner.rotation_euler = (0.0, math.radians(48), 0.0)

# Connecting axle trunnions precisely spanning collar-to-collar (zero floating rods!)
for s in (-1, 1):
    create_cylinder(
        f"Axle_OuterMid_{'P' if s > 0 else 'N'}",
        radius=0.044,
        depth=0.46,
        verts=16,
        location=(s * 2.15, 0.0, 0.0),
        rotation=(0.0, math.pi / 2, 0.0),
        mat=mat_brass,
        bevel=0.006,
        parent=gimbal_outer,
    )
    create_cylinder(
        f"Axle_MidInner_{'P' if s > 0 else 'N'}",
        radius=0.038,
        depth=0.44,
        verts=16,
        location=(0.0, s * 1.70, 0.0),
        rotation=(math.pi / 2, 0.0, 0.0),
        mat=mat_brass,
        bevel=0.005,
        parent=gimbal_mid,
    )
    # Inner->Polar axis tie-pins linking Inner ring vertically toward Polar Hubs
    create_cylinder(
        f"Pin_InnerCore_{'P' if s > 0 else 'N'}",
        radius=0.028,
        depth=0.22,
        verts=12,
        location=(s * 1.38, 0.0, 0.0),
        rotation=(0.0, math.pi / 2, 0.0),
        mat=mat_amber_glow,
        bevel=0.004,
        parent=gimbal_inner,
    )

# 6. Six Sleek Orbital Relay Drones (sharp faceted armor blades, no chunky cylinders!)
drone_grp = create_empty("Orbital_Drones", root)
for i in range(6):
    ang = (i / 6) * math.tau + 0.25
    r = 3.05 + (0.28 if i % 2 == 0 else -0.1)
    z = 0.22 * math.sin(i * 1.9)
    d = create_empty(f"Drone_{i}", drone_grp)
    d.location = (math.cos(ang) * r, math.sin(ang) * r, z)
    d.rotation_euler = (0.0, 0.0, ang + math.pi)

    bm_d = bmesh.new()
    bmesh.ops.create_cone(bm_d, cap_ends=True, segments=6, radius1=0.095, radius2=0.015, depth=0.36)
    mesh_d = bpy.data.meshes.new(f"Drone_Body_{i}")
    bm_d.to_mesh(mesh_d)
    bm_d.free()
    body = bpy.data.objects.new(f"Drone_Body_{i}", mesh_d)
    body.rotation_euler = (0.0, math.pi / 2, 0.0)
    body.scale = (1.0, 0.65, 1.0)
    body.data.materials.append(mat_gunmetal)
    add_bevel(body, width=0.005, segments=1)
    link_obj(body, d)

    # Swept stabilizer wings joined squarely into the hex hull
    for side in (-1, 1):
        create_box(
            f"Drone_Wing_{i}_{'L' if side < 0 else 'R'}",
            (0.24, 0.022, 0.095),
            location=(-0.05, side * 0.095, 0.0),
            rotation=(0.0, 0.0, side * -0.45),
            mat=mat_brass,
            bevel=0.003,
            parent=d,
        )

    # Slender sensor mast & glowing beacon tip
    create_cylinder(f"Drone_Mast_{i}", 0.011, 0.44, verts=8, location=(-0.08, 0.0, 0.24), mat=mat_brass, bevel=0.0, parent=d)
    bm_tip = bmesh.new()
    bmesh.ops.create_uvsphere(bm_tip, u_segments=10, v_segments=8, radius=0.032)
    mesh_tip = bpy.data.meshes.new(f"Drone_Beacon_{i}")
    bm_tip.to_mesh(mesh_tip)
    bm_tip.free()
    tip = bpy.data.objects.new(f"Drone_Beacon_{i}", mesh_tip)
    tip.location = (-0.08, 0.0, 0.47)
    tip.data.materials.append(mat_amber_glow)
    set_smooth(tip)
    link_obj(tip, d)

# ---------------------------------------------------------------------------
# Studio Lighting & Camera for visual preview render
# ---------------------------------------------------------------------------
world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.018, 0.028, 0.055, 1.0)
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

add_area_light("Key_Warm", (5.5, -5.2, 5.0), (0, 0, 0), 950, (1.0, 0.87, 0.68), 4.0)
add_area_light("Rim_Cool", (-6.2, 4.8, 3.2), (0, 0, 0), 820, (0.48, 0.72, 1.0), 4.5)
add_area_light("Fill_Under", (0.5, -3.5, -4.5), (0, 0, 0), 260, (0.92, 0.64, 0.28), 5.0)

cam_data = bpy.data.cameras.new("PreviewCamera")
cam_data.lens = 40
cam_obj = bpy.data.objects.new("PreviewCamera", cam_data)
cam_obj.location = (5.8, -8.2, 3.6)
direction = Vector((0, 0, 0.0)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

# Save .blend BEFORE exporting so user has the full editable source file
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)

# Export ONLY the 3D assembly (exclude camera/lights) to glTF 2.0 (.glb)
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

# Render crisp visual verification preview
scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in scene.render.bl_rna.properties['render_engine' if 'render_engine' in scene.render.bl_rna.properties else 'engine'].enum_items] else 'BLENDER_EEVEE'
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = PREVIEW_PATH
bpy.ops.render.render(write_still=True)

print("DONE_BLENDER_BUILD")
print("BLEND:", BLEND_PATH, os.path.getsize(BLEND_PATH))
print("GLB:", GLB_PATH, os.path.getsize(GLB_PATH))
print("PREVIEW:", PREVIEW_PATH, os.path.getsize(PREVIEW_PATH))
